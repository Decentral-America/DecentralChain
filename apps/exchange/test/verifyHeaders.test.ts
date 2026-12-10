/**
 * The exchange ships on Cloudflare Pages, so `public/_headers` (copied verbatim
 * into dist/) is the only security-header policy that reaches users — the
 * nginx configs in this app are never in that path. These tests hold that file,
 * and the checker the deploy runs against the real dist/_headers, to the policy.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCspPresent } from '../scripts/checkCspPresent.js';
import {
  checkBundleOrigins,
  checkHeaders,
  headersForPattern,
  NON_FETCH_ORIGINS,
  parseCsp,
  parseHeadersFile,
  requiredOriginsFor,
  resolveBuildNetwork,
  scanBundleOrigins,
  sourceAllows,
  withCspReportOnly,
  withNoindexHeader,
} from '../scripts/verifyHeaders.js';

const HEADERS = readFileSync(path.resolve(import.meta.dirname, '../public/_headers'), 'utf8');
const PRE_FIX = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Cache-Control: no-cache, no-store, must-revalidate

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;

describe('public/_headers', () => {
  it('passes every check for a mainnet build', () => {
    expect(
      checkHeaders(HEADERS, { network: 'mainnet', requiredOrigins: requiredOriginsFor('mainnet') }),
    ).toEqual([]);
  });

  it('passes every check for a testnet build once the noindex header is added', () => {
    expect(
      checkHeaders(withNoindexHeader(HEADERS), {
        network: 'testnet',
        requiredOrigins: requiredOriginsFor('testnet'),
      }),
    ).toEqual([]);
  });

  it('requires the noindex rule on testnet builds', () => {
    expect(checkHeaders(HEADERS, { network: 'testnet' })).toContain(
      'testnet build must send X-Robots-Tag: noindex',
    );
  });
});

describe('cross-origin policy and local wallet bridge', () => {
  it('keeps window.opener for popups so the Solflare web wallet can reply', () => {
    const root = headersForPattern(parseHeadersFile(HEADERS), '/*');
    expect(root.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
  });

  it('rejects a Cross-Origin-Opener-Policy other than same-origin-allow-popups', () => {
    const strict = HEADERS.replace('same-origin-allow-popups', 'same-origin');
    expect(checkHeaders(strict, { network: 'mainnet' })).toContain(
      '/* Cross-Origin-Opener-Policy must be same-origin-allow-popups (wallet popups need opener messaging)',
    );
    const unsafe = HEADERS.replace('same-origin-allow-popups', 'unsafe-none');
    expect(checkHeaders(unsafe, { network: 'mainnet' })).toContain(
      '/* Cross-Origin-Opener-Policy must be same-origin-allow-popups (wallet popups need opener messaging)',
    );
  });

  it('lets the mobile wallet adapter reach its localhost websocket on any port', () => {
    const connect = parseCsp(
      headersForPattern(parseHeadersFile(HEADERS), '/*').get('content-security-policy') ?? '',
    ).get('connect-src');
    expect(connect).toContain('ws://localhost:*');
    expect(checkHeaders(HEADERS, { network: 'mainnet' })).toEqual([]);
  });

  it('still rejects bare scheme sources', () => {
    for (const bare of ['ws:', 'wss:', 'http:', 'https:', '*']) {
      const file = HEADERS.replace('ws://localhost:*', bare);
      expect(checkHeaders(file, { network: 'mainnet' })).toContain(
        `CSP connect-src must not contain the bare source ${bare}`,
      );
    }
  });

  it('matches a host source with a wildcard port but not another host or scheme', () => {
    expect(sourceAllows('ws://localhost:*', 'ws://localhost:51337')).toBe(true);
    expect(sourceAllows('ws://localhost:*', 'ws://localhost:*')).toBe(true);
    expect(sourceAllows('ws://localhost:*', 'ws://evil.test:51337')).toBe(false);
    expect(sourceAllows('ws://localhost:*', 'wss://localhost:51337')).toBe(false);
    expect(sourceAllows('ws://localhost:8080', 'ws://localhost:9090')).toBe(false);
    expect(sourceAllows('ws://localhost:8080', 'ws://localhost:8080')).toBe(true);
    expect(sourceAllows('ws://localhost:8080', 'ws://localhost:*')).toBe(false);
  });
});

describe('checkHeaders', () => {
  it('rejects the file that shipped before the fix', () => {
    const problems = checkHeaders(PRE_FIX, { network: 'mainnet' });
    expect(problems).toContain('/* has no Content-Security-Policy');
    expect(problems).toContain('/* X-Frame-Options must be DENY');
    expect(problems).toContain('HSTS max-age 0 is below one year');
    expect(problems).toContain(
      '/* must not set Cache-Control: Cloudflare merges it into /assets/* and breaks immutable caching',
    );
  });

  it("rejects script-src 'unsafe-inline' and a missing frame-ancestors", () => {
    const file = `/*\n  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'\n`;
    const problems = checkHeaders(file, { network: 'mainnet' });
    expect(problems).toContain("CSP script-src must not allow 'unsafe-inline'");
    expect(problems).toContain('CSP frame-ancestors is "", expected "\'none\'"');
  });

  it('rejects a connect-src that does not cover a configured service', () => {
    const file = `/*\n  Content-Security-Policy: connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'\n`;
    expect(
      checkHeaders(file, {
        network: 'mainnet',
        requiredOrigins: ['https://testnet-matcher.decentralchain.io'],
      }),
    ).toContain('CSP connect-src does not allow https://testnet-matcher.decentralchain.io');
  });
});

describe('broad CSP sources', () => {
  const policy = (directive: string) =>
    `/*\n  Content-Security-Policy: default-src 'self'; ${directive}; frame-ancestors 'none'; object-src 'none'; base-uri 'self'\n`;

  it.each([
    ['connect-src', '*'],
    ['connect-src', 'https:'],
    ['connect-src', 'wss:'],
    ['frame-src', 'https:'],
    ['frame-src', '*'],
    ['script-src', 'http:'],
    ['script-src', 'ws:'],
    ['script-src', '*'],
  ])('rejects %s containing a bare %s', (directive, source) => {
    expect(checkHeaders(policy(`${directive} 'self' ${source}`), { network: 'mainnet' })).toContain(
      `CSP ${directive} must not contain the bare source ${source}`,
    );
  });

  it('accepts host sources and leaves img-src alone', () => {
    const problems = checkHeaders(
      policy("connect-src 'self' https://*.decentralchain.io; img-src 'self' https:"),
      { network: 'mainnet' },
    );
    expect(problems.filter((p) => p.includes('bare source'))).toEqual([]);
  });
});

describe('NON_FETCH_ORIGINS', () => {
  it('lists only the localhost origins the bundled libraries reference', () => {
    expect(NON_FETCH_ORIGINS.has('ws://localhost')).toBe(false);
    expect([...NON_FETCH_ORIGINS.keys()].filter((o) => o.includes('localhost'))).toEqual([
      'http://localhost',
      'ws://localhost:8080',
    ]);
  });

  it('fails a build that enables Google Analytics while the CSP still blocks its loader', () => {
    expect(checkHeaders(HEADERS, { analyticsEnabled: true, network: 'mainnet' })).toContain(
      'VITE_GA_MEASUREMENT_ID is set but CSP script-src does not allow https://www.googletagmanager.com',
    );
    expect(checkHeaders(HEADERS, { analyticsEnabled: false, network: 'mainnet' })).toEqual([]);
  });
});

describe('resolveBuildNetwork', () => {
  it('fails a production build with no VITE_NETWORK instead of defaulting to mainnet', () => {
    expect(() => resolveBuildNetwork({}, true)).toThrow('VITE_NETWORK');
    expect(() => resolveBuildNetwork({ VITE_NETWORK: '' }, true)).toThrow('VITE_NETWORK');
  });

  it('fails on an unknown network', () => {
    expect(() => resolveBuildNetwork({ VITE_NETWORK: 'devnet' }, true)).toThrow('devnet');
  });

  it('returns the configured network', () => {
    expect(resolveBuildNetwork({ VITE_NETWORK: 'testnet' }, true)).toBe('testnet');
    expect(resolveBuildNetwork({ VITE_NETWORK: 'mainnet' }, false)).toBe('mainnet');
  });

  it('lets a non-production build run without one (treated as mainnet: no noindex)', () => {
    expect(resolveBuildNetwork({}, false)).toBe('mainnet');
  });
});

describe('withNoindexHeader', () => {
  it('adds the header inside the single /* rule, not as a second /* rule', () => {
    const out = withNoindexHeader(HEADERS);
    expect(out.split('\n').filter((line) => line.trim() === '/*')).toHaveLength(1);
    const rules = parseHeadersFile(out);
    expect(rules.find((rule) => rule.pattern === '/*')?.headers).toContainEqual({
      name: 'x-robots-tag',
      value: 'noindex, nofollow',
    });
    expect(rules.find((rule) => rule.pattern === '/assets/*')?.headers).toEqual([
      { name: 'cache-control', value: 'public, max-age=31536000, immutable' },
    ]);
  });

  it('refuses a _headers file with no /* rule', () => {
    expect(() => withNoindexHeader('/assets/*\n  A: b\n')).toThrow('no /* rule');
  });
});

describe('parsing helpers', () => {
  it('parses patterns, headers and detach lines', () => {
    const rules = parseHeadersFile('# c\n/a/*\n  X-One: 1\n  ! X-Two\n');
    expect(rules).toEqual([
      {
        headers: [
          { name: 'x-one', value: '1' },
          { name: 'x-two', value: null },
        ],
        pattern: '/a/*',
      },
    ]);
  });

  it('splits CSP directives', () => {
    expect(
      parseCsp("default-src 'self'; connect-src 'self' https://a.b").get('connect-src'),
    ).toEqual(["'self'", 'https://a.b']);
  });

  it('matches wildcard and exact sources by scheme and host', () => {
    expect(
      sourceAllows('https://*.decentralchain.io', 'https://testnet-node.decentralchain.io'),
    ).toBe(true);
    expect(sourceAllows('wss://*.decentralchain.io', 'wss://testnet-ws.decentralchain.io/ws')).toBe(
      true,
    );
    expect(sourceAllows('https://*.decentralchain.io', 'https://decentralchain.io.evil.test')).toBe(
      false,
    );
    expect(sourceAllows('https://*.decentralchain.io', 'wss://testnet-ws.decentralchain.io')).toBe(
      false,
    );
  });
});

describe('template-built bundle origins', () => {
  const distWith = (body: string): string => {
    const dir = mkdtempSync(path.join(tmpdir(), 'verify-headers-'));
    mkdirSync(path.join(dir, 'assets'));
    writeFileSync(path.join(dir, 'assets/a.js'), body);
    return dir;
  };

  it('detects a template-built port as a wildcard-port origin', () => {
    const dir = distWith('new WebSocket(`ws://localhost:${port}/solana-wallet`)');
    expect(scanBundleOrigins(dir)).toEqual(['ws://localhost:*']);
  });

  it('keeps the literal part of a partly templated host', () => {
    const dir = distWith('fetch(`https://${tenant}.decentralchain.io/x`)');
    expect(scanBundleOrigins(dir)).toEqual(['https://placeholder.decentralchain.io']);
  });

  it('reports a fully templated host as unverifiable', () => {
    const dir = distWith('new WebSocket(`wss://${e.relayDomain}/reflect`)');
    expect(scanBundleOrigins(dir)).toEqual(['wss://<templated-host>']);
  });

  it('accepts the wildcard-port origin through connect-src', () => {
    expect(checkBundleOrigins(HEADERS, ['ws://localhost:*'])).toEqual([]);
    const without = HEADERS.replace(' ws://localhost:*', '');
    expect(checkBundleOrigins(without, ['ws://localhost:*'])).toEqual([
      'bundle references ws://localhost:*, which is not in CSP connect-src or frame-src',
    ]);
  });

  it('fails a fully templated host unless an allowlist entry covers it', () => {
    expect(checkBundleOrigins(HEADERS, ['wss://<templated-host>'], new Map())).toEqual([
      'bundle references wss://<templated-host>, a host built at runtime that cannot be checked against CSP connect-src or frame-src',
    ]);
    expect(
      checkBundleOrigins(
        HEADERS,
        ['wss://<templated-host>'],
        new Map([['wss://<templated-host>', 'documented relay']]),
      ),
    ).toEqual([]);
  });
});

describe('bundle origins', () => {
  const csp = HEADERS;
  const distWith = (files: Record<string, string>): string => {
    const dir = mkdtempSync(path.join(tmpdir(), 'verify-headers-'));
    mkdirSync(path.join(dir, 'assets'));
    for (const [name, body] of Object.entries(files)) writeFileSync(path.join(dir, name), body);
    return dir;
  };

  it('finds absolute http(s)/ws(s) origins in js, html and css but not in source maps', () => {
    const dir = distWith({
      'assets/a.js':
        'fetch(`https://testnet-node.decentralchain.io/blocks`);new WebSocket("wss://x.decentralchain.io/ws")',
      'assets/a.js.map': '"https://only-in-a-map.example"',
      'assets/b.css': 'a{background:url(https://cdn.jsdelivr.net/x.png)}',
      'index.html': '<a href="https://github.com/x">x</a>',
    });
    expect(scanBundleOrigins(dir)).toEqual([
      'https://cdn.jsdelivr.net',
      'https://github.com',
      'https://testnet-node.decentralchain.io',
      'wss://x.decentralchain.io',
    ]);
  });

  it('reports the host of a URL with credentials, not the credentials', () => {
    const dir = distWith({ 'assets/a.js': '"https://abc123@o1.ingest.de.sentry.io/42"' });
    expect(scanBundleOrigins(dir)).toEqual(['https://o1.ingest.de.sentry.io']);
  });

  it('accepts origins that connect-src covers and documented non-fetch references', () => {
    expect(
      checkBundleOrigins(csp, [
        'https://testnet-node.decentralchain.io',
        'wss://testnet-ws.decentralchain.io',
        'https://o1.ingest.de.sentry.io',
        'http://www.w3.org',
        'https://github.com',
      ]),
    ).toEqual([]);
  });

  it('fails on an origin the CSP would block', () => {
    expect(checkBundleOrigins(csp, ['https://tracker.example.com'])).toEqual([
      'bundle references https://tracker.example.com, which is not in CSP connect-src or frame-src',
    ]);
  });

  it('fails a built dist whose bundle calls an origin missing from the _headers CSP', () => {
    const dir = distWith({ 'assets/a.js': 'fetch("https://new-backend.example.org/api")' });
    writeFileSync(path.join(dir, '_headers'), HEADERS);
    expect(
      checkHeaders(HEADERS, {
        bundleOrigins: scanBundleOrigins(dir),
        network: 'mainnet',
      }),
    ).toContain(
      'bundle references https://new-backend.example.org, which is not in CSP connect-src or frame-src',
    );
  });
});

describe('ECO-129 CSP hardening', () => {
  const scriptRun = (file: string) =>
    spawnSync(
      process.execPath,
      [path.resolve(import.meta.dirname, '../scripts/checkCspPresent.js'), file],
      {
        encoding: 'utf8',
      },
    );
  const cspOf = (text: string) =>
    parseCsp(headersForPattern(parseHeadersFile(text), '/*').get('content-security-policy') ?? '');

  it('ships an enforcing CSP without unsafe-eval, unsafe-inline scripts, TradingView or TradingView hosts', () => {
    expect(HEADERS).not.toMatch(/'unsafe-eval'|tradingview/);
    // 'wasm-unsafe-eval' lets the wallet crypto compile its WebAssembly; it does not allow eval().
    expect(cspOf(HEADERS).get('script-src')).toEqual(["'self'", 'blob:', "'wasm-unsafe-eval'"]);
  });

  it('rejects a CSP that re-adds unsafe-eval', () => {
    const bad = HEADERS.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'");
    expect(checkHeaders(bad, { network: 'mainnet' })).toContain(
      "CSP script-src must not allow 'unsafe-eval'",
    );
  });

  it('check-csp script passes on the real _headers', () => {
    expect(scriptRun(path.resolve(import.meta.dirname, '../public/_headers')).status).toBe(0);
  });

  it('check-csp script fails (exit 1) when the Content-Security-Policy header is removed', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'csp-'));
    const file = path.join(dir, '_headers');
    writeFileSync(file, HEADERS.replace(/^ {2}Content-Security-Policy:.*\n/m, ''));
    const result = scriptRun(file);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('no Content-Security-Policy');
    expect(checkCspPresent(HEADERS)).toEqual([]);
  });

  it('Report-Only switch renames the header, adds report-uri, and checkHeaders accepts it only in that mode', () => {
    const ro = withCspReportOnly(
      HEADERS,
      'https://o0.ingest.de.sentry.io/api/1/security/?sentry_key=k',
    );
    expect(ro).toContain('Content-Security-Policy-Report-Only:');
    expect(ro).toContain('report-uri https://o0.ingest.de.sentry.io');
    expect(ro).not.toMatch(/^ {2}Content-Security-Policy:/m);
    expect(checkHeaders(ro, { cspMode: 'report-only', network: 'mainnet' })).toEqual([]);
    expect(checkHeaders(ro, { network: 'mainnet' })).toContain('/* has no Content-Security-Policy');
    expect(() => withCspReportOnly(PRE_FIX)).toThrow();
  });

  it('testnet-only: a Report-Only testnet build still requires noindex and testnet origins', () => {
    const ro = withNoindexHeader(withCspReportOnly(HEADERS));
    expect(
      checkHeaders(ro, {
        cspMode: 'report-only',
        network: 'testnet',
        requiredOrigins: requiredOriginsFor('testnet'),
      }),
    ).toEqual([]);
  });
});
