/**
 * Rows for the markets screens, desktop and mobile: the network's visible pairs
 * with their last price, 24h change and 24h volume.
 *
 * The figures come from one batched data-service request (`usePairStats`), not
 * one request per row.
 */

import { type TradingPair } from '@/stores/dexStore';
import { getAssetDisplayName } from './tradingPairs';
import { useAvailablePairs } from './useAvailablePairs';
import { type PairStatsResult, usePairStats } from './usePairStats';

export interface MarketRow {
  id: string;
  pair: TradingPair;
  base: string;
  symbol: string;
  /** Last trade price, or a stand-in when there is none to show. */
  price: string;
  /** Percent change; absent for a market with no figures, never zero. */
  change?: number;
  changeLabel?: string;
  /** 24h volume, or why the row has no figures. */
  note: string;
}

export interface Markets {
  status: 'loading' | 'error' | 'ready';
  rows: MarketRow[];
  /** The pairs are listed but their figures could not be fetched. */
  statsFailed: boolean;
}

const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 8 });

function toRow(pair: TradingPair, stats: PairStatsResult): MarketRow {
  const id = `${pair.amountAsset}/${pair.priceAsset}`;
  const base = pair.amountAssetName || getAssetDisplayName(pair.amountAsset);
  const quote = pair.priceAssetName || getAssetDisplayName(pair.priceAsset);
  const row = { base, id, pair, symbol: `${base} / ${quote}` };

  if (stats.status !== 'ready') {
    return stats.status === 'loading'
      ? { ...row, note: 'Loading price', price: '…' }
      : { ...row, note: 'Price unavailable', price: 'n/a' };
  }

  const stat = stats.traded.get(id);
  if (!stat) return { ...row, note: 'No trades in 24h', price: '—' };
  return {
    ...row,
    change: stat.change24h,
    changeLabel: `${stat.change24h > 0 ? '+' : ''}${stat.change24h.toFixed(2)}%`,
    note: `Vol ${format(stat.volume24h)} ${base}`,
    price: format(stat.lastPrice),
  };
}

export function useMarkets(): Markets {
  const { error, isLoading, pairs } = useAvailablePairs();
  const stats = usePairStats(pairs, true);

  return {
    rows: pairs.map((pair) => toRow(pair, stats)),
    statsFailed: stats.status === 'error',
    // A failed background refetch of the list keeps the pairs already shown.
    status: isLoading ? 'loading' : error && pairs.length === 0 ? 'error' : 'ready',
  };
}
