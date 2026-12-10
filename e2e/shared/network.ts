/**
 * ECO-121 — recorded network fixtures and the request guard shared by the app suites.
 *
 * Every request to a chain host is answered from `<fixtures>/network.json`. A request with
 * no recording is aborted and fails the test, so a mocked project never reaches the network.
 * Re-record with `E2E_RECORD=1 playwright test --project=chromium --workers=1`.
 * The `live-testnet` project bypasses all of this; it only adds the CORS header below.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { type BrowserContext, type Request, type Route, type TestInfo } from '@playwright/test';

export const LIVE_PROJECT = 'live-testnet';

const CHAIN_HOST = /(^|\.)(decentralchain\.io|decentralscan\.com)$/i;
/** Dev-server proxy prefixes that forward to a live service. */
const DEV_PROXY = /^\/(node-proxy|matcher|bridge-api|solana-rpc|trading-view)(\/|$)/;

interface Recording {
  body: string;
  contentType: string;
  status: number;
}

export interface NetworkMock {
  /** Answers every request whose key matches, ahead of the recordings. Newest wins. */
  /** `json` may be a function of the request URL. */
  override(pattern: RegExp, json: unknown): void;
}

const load = (file: string): Record<string, Recording> =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};

export function isGuarded(url: URL): boolean {
  if (CHAIN_HOST.test(url.hostname)) return true;
  return url.hostname === 'localhost' && DEV_PROXY.test(url.pathname);
}

function keyOf(request: Request): string {
  const url = new URL(request.url());
  const host = url.hostname === 'localhost' ? 'dev-proxy' : url.hostname;
  const body = request.method() === 'POST' ? ` ${request.postData() ?? ''}` : '';
  url.searchParams.sort();
  return `${request.method()} ${host}${url.pathname}${url.search}${body}`;
}

/** The key without query string and body, for requests that embed the clock. */
const pathOf = (key: string): string => key.split(' ').slice(0, 2).join(' ').split('?')[0] ?? key;
/** The path with heights and ids blanked: how many of those a page asks for depends on timing. */
const shapeOf = (key: string): string =>
  pathOf(key).replace(/\/(\d+|[1-9A-HJ-NP-Za-km-z]{32,})(?=\/|$)/g, '/:id');

/** Fetches the live response once and adds it to the fixture file. */
async function capture(
  route: Route,
  key: string,
  fixtureFile: string,
  recordings: Record<string, Recording>,
): Promise<Recording> {
  const response = await route.fetch();
  const hit = {
    body: await response.text(),
    contentType: response.headers()['content-type'] ?? 'application/json',
    status: response.status(),
  };
  recordings[key] = hit;
  const merged = { ...load(fixtureFile), ...recordings };
  const sorted = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(fixtureFile, `${JSON.stringify(sorted, null, 2)}\n`);
  return hit;
}

/**
 * The testnet node and matcher send CORS headers only to the deployed sites, so a suite
 * served from localhost reads their answers as "Failed to fetch". Requests still go to
 * testnet; only the response header the browser checks is added.
 */
async function allowLocalOrigin(context: BrowserContext): Promise<void> {
  await context.route(
    (url) => CHAIN_HOST.test(url.hostname),
    async (route) => {
      const origin = (await route.request().headerValue('origin')) ?? '*';
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'access-control-allow-credentials': 'true',
          'access-control-allow-origin': origin,
        },
      });
    },
  );
}

export async function mockNetwork(
  context: BrowserContext,
  fixtureFile: string,
  testInfo: TestInfo,
  use: (mock: NetworkMock) => Promise<void>,
): Promise<void> {
  const overrides: Array<[RegExp, unknown]> = [];
  const mock: NetworkMock = { override: (pattern, json) => overrides.unshift([pattern, json]) };
  if (testInfo.project.name === LIVE_PROJECT) {
    await allowLocalOrigin(context);
    await use(mock);
    await context.unrouteAll({ behavior: 'ignoreErrors' });
    return;
  }

  const record = process.env.E2E_RECORD === '1';
  const recordings = load(fixtureFile);
  const unrecorded = new Set<string>();

  const handle = async (route: Route): Promise<void> => {
    const request = route.request();
    const key = keyOf(request);
    const headers = {
      'access-control-allow-credentials': 'true',
      'access-control-allow-origin': (await request.headerValue('origin')) ?? '*',
    };
    const override = overrides.find(([pattern]) => pattern.test(key));
    if (override) {
      const json =
        typeof override[1] === 'function' ? override[1](new URL(request.url())) : override[1];
      await route.fulfill({ headers, json });
      return;
    }
    const near = (same: (k: string) => string) =>
      Object.entries(recordings).find(([other]) => same(other) === same(key))?.[1];
    // While recording, only an exact key counts, so that new ones are captured.
    let hit = recordings[key] ?? (record ? undefined : (near(pathOf) ?? near(shapeOf)));
    if (!hit && record) hit = await capture(route, key, fixtureFile, recordings);
    if (!hit) {
      unrecorded.add(key);
      await route.abort('blockedbyclient');
      return;
    }
    await route.fulfill({ ...hit, headers });
  };

  await context.route(isGuarded, handle);
  // Sockets are accepted and left silent: no frame ever reaches a live service.
  await context.routeWebSocket(isGuarded, () => {});

  await use(mock);

  await context.unrouteAll({ behavior: 'ignoreErrors' });
  if (unrecorded.size > 0) {
    throw new Error(`Request guard: no recorded fixture for\n${[...unrecorded].join('\n')}`);
  }
}
