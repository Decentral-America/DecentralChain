import { describe, expect, it } from 'vitest';
import { buildCsp, DEFAULT_CSP_ENV, generateNonce, parseDirectives } from './csp';

const NONCE = 'dGVzdC1ub25jZQ==';

describe('generateNonce', () => {
  it('returns unpredictable base64 values', () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(a).not.toBe(b);
  });
});

describe('buildCsp', () => {
  const csp = parseDirectives(buildCsp(NONCE, {}));

  it('puts the nonce in script-src and never allows unsafe-inline scripts', () => {
    expect(csp['script-src']).toEqual(["'self'", `'nonce-${NONCE}'`]);
    expect(csp['script-src']).not.toContain("'unsafe-inline'");
  });

  it('allows OSM tile subdomains and data: images', () => {
    expect(csp['img-src']).toEqual(
      expect.arrayContaining(["'self'", 'data:', 'https://*.tile.openstreetmap.org']),
    );
  });

  it('keeps the framing and base restrictions', () => {
    expect(csp['frame-ancestors']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
  });

  it('falls back to the mainnet defaults for connect-src', () => {
    expect(csp['connect-src']).toEqual([
      "'self'",
      'https://mainnet-node.decentralchain.io',
      'https://mainnet-matcher.decentralchain.io',
      'https://data-service.decentralchain.io',
    ]);
  });

  it('derives connect-src origins from the DCC_* env vars', () => {
    const header = buildCsp(NONCE, {
      DCC_DATA_SERVICE_URL: 'https://testnet-data.decentralchain.io/v0',
      DCC_MATCHER_URL: 'https://testnet-matcher.decentralchain.io',
      DCC_NODE_URL: 'https://testnet-node.decentralchain.io/',
    });
    expect(parseDirectives(header)['connect-src']).toEqual([
      "'self'",
      'https://testnet-node.decentralchain.io',
      'https://testnet-matcher.decentralchain.io',
      'https://testnet-data.decentralchain.io',
    ]);
  });

  it('deduplicates origins and keeps a non-default port', () => {
    const header = buildCsp(NONCE, {
      DCC_DATA_SERVICE_URL: 'http://localhost:3001/v0',
      DCC_MATCHER_URL: 'http://localhost:6886',
      DCC_NODE_URL: 'http://localhost:6886/',
    });
    expect(parseDirectives(header)['connect-src']).toEqual([
      "'self'",
      'http://localhost:6886',
      'http://localhost:3001',
    ]);
  });

  it('ignores unparsable env values instead of widening the policy', () => {
    const header = buildCsp(NONCE, { DCC_NODE_URL: 'not a url; script-src *' });
    expect(parseDirectives(header)['connect-src']).not.toContain('*');
    expect(header.match(/script-src/g)).toHaveLength(1);
  });

  it('exposes the defaults used when env is empty', () => {
    expect(DEFAULT_CSP_ENV.DCC_NODE_URL).toBe('https://mainnet-node.decentralchain.io');
  });
});
