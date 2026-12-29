/**
 * Last price, 24h change and 24h volume for many markets at once, from data-service pair
 * stats (`/v0/pairs`). The stats table covers the last 24 hours, so a market
 * with no trade in that window has no entry.
 */
import { base58Decode, address as buildAddress } from '@decentralchain/ts-lib-crypto';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { useMatcherSettings } from '@/api/services/matcherService';
import { NetworkConfig } from '@/config/networkConfig';
import { type TradingPair } from '@/stores/dexStore';

export interface PairStat {
  lastPrice: number;
  /** Percent change from the first to the last trade of the window. */
  change24h: number;
  /** 24h volume in units of the amount asset. */
  volume24h: number;
}

/**
 * `traded` is keyed by `amountAsset/priceAsset`; a market missing from it has
 * no trades.
 */
export type PairStatsResult =
  { status: 'loading' | 'error' } | { status: 'ready'; traded: Map<string, PairStat> };

interface PairsResponse {
  data: Array<{
    data: {
      firstPrice: string | number;
      lastPrice: string | number;
      txsCount: number;
      volume: string | number;
    } | null;
  }>;
}

export function usePairStats(pairs: TradingPair[], enabled: boolean): PairStatsResult {
  const settings = useMatcherSettings({ enabled });
  const matcherKey = settings.data?.matcherPublicKey;
  const ids = pairs.map((p) => `${p.amountAsset}/${p.priceAsset}`);

  const query = useQuery({
    enabled: enabled && !!matcherKey && ids.length > 0,
    queryFn: async () => {
      const matcher = buildAddress(
        { publicKey: base58Decode(matcherKey ?? '') },
        NetworkConfig.getFullConfig().code.charCodeAt(0),
      );
      // POST, because a long market list does not fit in a URL. The raw reply
      // keeps one entry per requested pair, in order; the data-service client
      // drops untraded pairs, which would shift every later price up a row.
      const { data } = await apiClient.post<PairsResponse>('/v0/pairs', { matcher, pairs: ids });
      const traded = new Map<string, PairStat>();
      ids.forEach((id, i) => {
        const stats = data.data[i]?.data;
        if (!stats || !(stats.txsCount > 0)) return;
        const first = Number(stats.firstPrice);
        const last = Number(stats.lastPrice);
        traded.set(id, {
          change24h: first > 0 ? ((last - first) / first) * 100 : 0,
          lastPrice: last,
          volume24h: Number(stats.volume),
        });
      });
      return traded;
    },
    queryKey: ['pairStats', matcherKey, ids],
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  if (query.data) return { status: 'ready', traded: query.data };
  return { status: settings.isError || query.isError ? 'error' : 'loading' };
}
