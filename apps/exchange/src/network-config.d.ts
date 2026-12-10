/** The one network config of this build, resolved by scripts/networkConfigPlugin.js. */
declare module 'virtual:network-config' {
  const config:
    | typeof import('./configs/mainnet.json')
    | typeof import('./configs/stagenet.json')
    | typeof import('./configs/testnet.json');
  export default config;
}
