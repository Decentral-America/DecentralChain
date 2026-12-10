// @vitest-environment node
/**
 * ECO-2125: a testnet build of the network configuration modules contains only
 * the testnet config, so it can resolve only testnet hosts. This runs a real
 * Vite build in `testnet` mode over the modules that read the network config.
 */
import path from 'node:path';
import { build, type Rolldown } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { networkConfigPath, networkConfigPlugin } from '../scripts/networkConfigPlugin.js';

const ROOT = path.resolve(import.meta.dirname, '..');
/** Network-neutral hosts: legal and support links shared by every network. */
const NEUTRAL_HOSTS = ['decentralchain.io'];

async function bundleFor(mode: 'testnet' | 'mainnet'): Promise<string> {
  vi.stubEnv('VITE_NETWORK', mode);
  const result = (await build({
    build: {
      lib: {
        entry: [
          path.join(ROOT, 'src/config/index.ts'),
          path.join(ROOT, 'src/contexts/ConfigContext.tsx'),
        ],
        formats: ['es'],
      },
      minify: false,
      rolldownOptions: { external: [/^react/] },
      write: false,
    },
    configFile: false,
    envDir: ROOT,
    logLevel: 'silent',
    mode,
    plugins: [networkConfigPlugin()],
    resolve: { alias: { '@': path.join(ROOT, 'src') } },
    root: ROOT,
  })) as Rolldown.RolldownOutput[];
  return result
    .flatMap((r) => r.output)
    .map((chunk) => (chunk.type === 'chunk' ? chunk.code : ''))
    .join('\n');
}

const hostsIn = (code: string) => [
  ...new Set([...code.matchAll(/(?:https?|wss?):\/\/([a-z0-9.-]+)/gi)].map((m) => m[1] ?? '')),
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('per-network build', () => {
  it('a testnet build resolves only testnet hosts', async () => {
    const code = await bundleFor('testnet');
    const hosts = hostsIn(code).filter((h) => !NEUTRAL_HOSTS.includes(h));
    expect(hosts).toContain('testnet-node.decentralchain.io');
    expect(hosts.filter((h) => !/^testnet[.-]/.test(h))).toEqual([]);
    expect(code).not.toMatch(/mainnet-(node|matcher)|stagenet[.-]/);
  }, 60_000);

  it('a mainnet build carries no test network host', async () => {
    const hosts = hostsIn(await bundleFor('mainnet'));
    expect(hosts).toContain('mainnet-node.decentralchain.io');
    expect(hosts.filter((h) => /^(testnet|stagenet)[.-]/.test(h))).toEqual([]);
  }, 60_000);

  it('picks one config per network and rejects unknown names', () => {
    expect(networkConfigPath('stagenet')).toMatch(/configs\/stagenet\.json$/);
    expect(networkConfigPath(undefined)).toMatch(/configs\/testnet\.json$/);
    expect(() => networkConfigPath('devnet')).toThrow('not one of');
  });
});
