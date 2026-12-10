/**
 * Content-Security-Policy for the SSR shell (ECO-124) — the single source of truth.
 *
 * Caddy must not set its own CSP: two policies are intersected by the browser and the
 * looser one would defeat the nonce. Scripts run only with the per-request nonce, so
 * `script-src` never needs `'unsafe-inline'`.
 */

export interface CspEnv {
  DCC_NODE_URL?: string | undefined;
  DCC_MATCHER_URL?: string | undefined;
  DCC_DATA_SERVICE_URL?: string | undefined;
}

/** Same fallbacks as the root loader, so the policy always matches window.__DCC_CONFIG__. */
export const DEFAULT_CSP_ENV = {
  DCC_DATA_SERVICE_URL: 'https://data-service.decentralchain.io/v0',
  DCC_MATCHER_URL: 'https://mainnet-matcher.decentralchain.io',
  DCC_NODE_URL: 'https://mainnet-node.decentralchain.io',
} as const satisfies Required<CspEnv>;

/** 16 random bytes, base64 — a fresh value for every response. */
export function generateNonce(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}

function originOf(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
}

function connectSources(env: CspEnv): string[] {
  const keys = ['DCC_NODE_URL', 'DCC_MATCHER_URL', 'DCC_DATA_SERVICE_URL'] as const;
  const origins = keys
    .map((key) => originOf(env[key] || DEFAULT_CSP_ENV[key]))
    .filter((origin): origin is string => origin !== null);
  return ["'self'", ...new Set(origins)];
}

export function buildCsp(nonce: string, env: CspEnv): string {
  const directives: Array<[string, string[]]> = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'", `'nonce-${nonce}'`]],
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:', 'https://*.tile.openstreetmap.org']],
    ['font-src', ["'self'", 'data:']],
    ['connect-src', connectSources(env)],
    ['frame-ancestors', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
    ['object-src', ["'none'"]],
  ];
  return directives.map(([name, sources]) => `${name} ${sources.join(' ')}`).join('; ');
}

/** Test helper: split a header back into `{ directive: sources[] }`. */
export function parseDirectives(header: string): Record<string, string[]> {
  return Object.fromEntries(
    header.split(';').map((part) => {
      const [name = '', ...sources] = part.trim().split(/\s+/);
      return [name, sources];
    }),
  );
}
