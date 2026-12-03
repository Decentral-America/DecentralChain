/**
 * One exchange build per network (ECO-2125): resolves `virtual:network-config`
 * to the single src/configs/<VITE_NETWORK>.json of the build, so no other
 * network's config is ever part of the module graph.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NETWORKS = ['mainnet', 'stagenet', 'testnet'];
const VIRTUAL_ID = 'virtual:network-config';

/** Path of the config file for a network; unset means testnet, unknown values throw. */
export function networkConfigPath(network) {
  const name = network || 'testnet';
  if (!NETWORKS.includes(name)) {
    throw new Error(`VITE_NETWORK "${name}" is not one of ${NETWORKS.join(', ')}`);
  }
  return path.join(APP_ROOT, 'src/configs', `${name}.json`);
}

export function networkConfigPlugin() {
  let file = '';
  return {
    configResolved(config) {
      file = networkConfigPath(config.env.VITE_NETWORK);
    },
    name: 'network-config',
    resolveId(id) {
      return id === VIRTUAL_ID ? file : undefined;
    },
  };
}
