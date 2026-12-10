import { describe, expect, it } from 'vitest';
import pr from '../../lighthouserc.json';
import testnet from '../../lighthouserc.testnet.json';

/** ECO-154 — the SRS budgets (PERF-04 and the ticket's performance floor) must stay gated. */
describe.each([
  ['pull request', pr, 'http://localhost:3000'],
  ['nightly testnet', testnet, 'https://testnet.decentralscan.com'],
])('Lighthouse CI config: %s', (_name, config, origin) => {
  const { collect, assert } = config.ci;

  it('audits Dashboard, Address and Transaction with the mobile form factor', () => {
    expect(collect.settings.formFactor).toBe('mobile');
    expect(collect.url.map((url) => new URL(url).origin)).toEqual([origin, origin, origin]);
    expect(collect.url.map((url) => new URL(url).pathname)).toEqual([
      '/',
      '/address',
      '/transaction',
    ]);
  });

  it('fails below performance 85 or above 200 KB of gzipped script', () => {
    expect(assert.assertions['categories:performance']).toEqual(['error', { minScore: 0.85 }]);
    expect(assert.assertions['resource-summary:script:size']).toEqual([
      'error',
      { maxNumericValue: 200 * 1024 },
    ]);
  });
});

describe('Lighthouse CI config: server', () => {
  it('measures a locally started react-router-serve build on pull requests', () => {
    expect(pr.ci.collect.startServerCommand).toContain('react-router-serve build/server/index.js');
    expect(testnet.ci.collect).not.toHaveProperty('startServerCommand');
  });
});
