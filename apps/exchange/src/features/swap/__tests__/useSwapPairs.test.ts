import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DCC_ASSET } from '@/config/amm';
import { type AmmPool } from '@/hooks/useAmm';
import { findPool, useSwapAssets } from '../useSwapPairs';

const pool = (token0: string, token1: string, feeBps = 30n) =>
  ({ feeBps, poolId: `${token0}:${token1}:${feeBps}`, token0, token1 }) as AmmPool;
const POOLS = [pool(DCC_ASSET, 'AssetAAAAAAA'), pool('AssetAAAAAAA', 'AssetBBBBBBB', 100n)];

describe('useSwapAssets', () => {
  it('lists each pooled asset once, with metadata or safe defaults', () => {
    const meta = new Map([['AssetAAAAAAA', { decimals: 2, name: 'Alpha' }]]);
    const { result } = renderHook(() => useSwapAssets(POOLS, meta as never));
    expect(result.current).toEqual([
      { assetId: DCC_ASSET, decimals: 8, name: 'DCC' },
      { assetId: 'AssetAAAAAAA', decimals: 2, name: 'Alpha' },
      { assetId: 'AssetBBBBBBB', decimals: 8, name: 'AssetB…' },
    ]);
  });

  it('is empty without pools', () => {
    const meta = new Map();
    const { result } = renderHook(() => useSwapAssets(undefined, meta));
    expect(result.current).toEqual([]);
  });
});

describe('findPool', () => {
  it('matches the pair in either order at the exact fee tier', () => {
    expect(findPool(POOLS, 'AssetBBBBBBB', 'AssetAAAAAAA', 100)).toBe(POOLS[1]);
    expect(findPool(POOLS, DCC_ASSET, 'AssetAAAAAAA', 30)).toBe(POOLS[0]);
    expect(findPool(POOLS, DCC_ASSET, 'AssetAAAAAAA', 100)).toBeUndefined();
    expect(findPool(undefined, 'a', 'b', 30)).toBeUndefined();
  });
});
