type Explorer = {
  account: (address: string) => string;
  accountTxs: (address: string) => string;
  accountNfts: (address: string) => string;
  tx: (txId: string) => string;
  asset: (assetId: string) => string;
};

const MAINNET = 'https://decentralscan.com';
const TESTNET = 'https://testnet.decentralscan.com';

// Only networks with a live explorer are listed; stagenet and custom networks have none.
// The two hosts run different explorer apps, so their URL shapes differ.
const explorers = new Map<string, Explorer>([
  [
    '?',
    {
      account: (address) => `${MAINNET}/address/${address}`,
      accountNfts: (address) => `${MAINNET}/address/${address}/nft`,
      accountTxs: (address) => `${MAINNET}/address/${address}/tx`,
      asset: (assetId) => `${MAINNET}/assets/${assetId}`,
      tx: (txId) => `${MAINNET}/tx/${txId}`,
    },
  ],
  [
    '!',
    {
      account: (address) => `${TESTNET}/address?addr=${address}`,
      accountNfts: (address) => `${TESTNET}/address?addr=${address}`,
      accountTxs: (address) => `${TESTNET}/address?addr=${address}`,
      asset: (assetId) => `${TESTNET}/asset?id=${assetId}`,
      tx: (txId) => `${TESTNET}/transaction?id=${txId}`,
    },
  ],
]);

export function getAccountLink(networkCode: string, address: string | null | undefined) {
  return explorers.get(networkCode)?.account(address ?? '');
}

export function getTxHistoryLink(networkCode: string, address: string) {
  return explorers.get(networkCode)?.accountTxs(address);
}

export function getNftsLink(networkCode: string, address: string) {
  return explorers.get(networkCode)?.accountNfts(address);
}

export function getTxDetailLink(networkCode: string, txId: string) {
  return explorers.get(networkCode)?.tx(txId);
}

export function getAssetDetailLink(networkCode: string, assetId: string) {
  return explorers.get(networkCode)?.asset(assetId);
}
