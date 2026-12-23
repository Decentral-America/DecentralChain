import { describe, expect, it } from 'vitest';
import {
  getAccountLink,
  getAssetDetailLink,
  getNftsLink,
  getTxDetailLink,
  getTxHistoryLink,
} from '.';

describe('explorer links', () => {
  it('points mainnet at decentralscan.com', () => {
    expect(getAccountLink('?', 'a')).toBe('https://decentralscan.com/address/a');
    expect(getTxHistoryLink('?', 'a')).toBe('https://decentralscan.com/address/a/tx');
    expect(getNftsLink('?', 'a')).toBe('https://decentralscan.com/address/a/nft');
    expect(getTxDetailLink('?', 't')).toBe('https://decentralscan.com/tx/t');
    expect(getAssetDetailLink('?', 's')).toBe('https://decentralscan.com/assets/s');
  });

  it('uses the scanner query routes on testnet', () => {
    expect(getAccountLink('!', 'a')).toBe('https://testnet.decentralscan.com/address?addr=a');
    expect(getTxDetailLink('!', 't')).toBe('https://testnet.decentralscan.com/transaction?id=t');
    expect(getAssetDetailLink('!', 's')).toBe('https://testnet.decentralscan.com/asset?id=s');
  });

  it('gives no link on networks without an explorer', () => {
    for (const code of ['S', 'x', '']) {
      expect(getAccountLink(code, 'a')).toBeUndefined();
      expect(getTxDetailLink(code, 't')).toBeUndefined();
    }
  });
});
