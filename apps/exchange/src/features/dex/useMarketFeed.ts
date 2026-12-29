/**
 * Fill the DEX store with the selected market's book and 24h figures.
 *
 * `features/dex/OrderBook` and the order forms only read the store, so every
 * screen that shows them mounts this. It is the one fetch path for both the
 * terminal and the order book page.
 */
import { useEffect } from 'react';
import { useMarketStats24h, useOrderBook } from '@/api/services/matcherService';
import {
  selectSetOrderBookError,
  selectSetOrderBookLoading,
  selectUpdateMarketData,
  selectUpdateOrderBook,
  type TradingPair,
  useDexStore,
} from '@/stores/dexStore';

const NO_MARKET_DATA = {
  currentPrice: 0,
  high24h: 0,
  lastPrice: 0,
  low24h: 0,
  priceChange24h: 0,
  priceChangePercent24h: 0,
  volume24h: 0,
};

export function useMarketFeed(
  pair: TradingPair | null,
  { pairsError, pairsLoading }: { pairsError: Error | null; pairsLoading: boolean },
): void {
  const updateOrderBook = useDexStore(selectUpdateOrderBook);
  const updateMarketData = useDexStore(selectUpdateMarketData);
  const setOrderBookLoading = useDexStore(selectSetOrderBookLoading);
  const setOrderBookError = useDexStore(selectSetOrderBookError);
  const amountAsset = pair?.amountAsset || '';
  const priceAsset = pair?.priceAsset || '';

  const {
    data: orderBookData,
    dataUpdatedAt,
    errorUpdatedAt,
    isError: isBookError,
    isLoading: isBookLoading,
  } = useOrderBook(amountAsset, priceAsset, 50, { enabled: !!pair });
  // A retry after a failed first fetch reports "loading" again; keep showing the
  // failure until a fetch succeeds instead of flickering between the two.
  const bookFailed = isBookError || errorUpdatedAt > dataUpdatedAt || (!pair && !!pairsError);
  const bookLoading = !bookFailed && (isBookLoading || (!pair && pairsLoading));
  useEffect(() => {
    setOrderBookLoading(bookLoading);
    setOrderBookError(bookFailed);
  }, [bookLoading, bookFailed, setOrderBookLoading, setOrderBookError]);

  useEffect(() => {
    // Nothing to show for this pair: drop the previous pair's levels, or the
    // spread and the forms' quick-fill keep quoting them.
    if (!orderBookData || bookFailed) {
      updateOrderBook({ asks: [], bids: [] });
      return;
    }
    updateOrderBook({
      asks: orderBookData.asks.map((ask, idx) => ({
        amount: ask.amount.toString(),
        id: `ask-${idx}`,
        price: ask.price.toString(),
        timestamp: orderBookData.timestamp,
        type: 'sell' as const,
      })),
      bids: orderBookData.bids.map((bid, idx) => ({
        amount: bid.amount.toString(),
        id: `bid-${idx}`,
        price: bid.price.toString(),
        timestamp: orderBookData.timestamp,
        type: 'buy' as const,
      })),
    });
  }, [orderBookData, bookFailed, updateOrderBook]);

  const { data: stats24h } = useMarketStats24h(amountAsset, priceAsset, { enabled: !!pair });
  useEffect(() => {
    // Not known for this pair yet: the previous pair's figures must not stand in.
    if (!stats24h) {
      updateMarketData(NO_MARKET_DATA);
      return;
    }
    const bestBid = orderBookData?.bids[0]?.price ?? 0;
    const bestAsk = orderBookData?.asks[0]?.price ?? 0;
    const mid = bestBid > 0 && bestAsk > 0 ? (bestBid + bestAsk) / 2 : bestBid || bestAsk || 0;
    updateMarketData({
      currentPrice: stats24h.hasTrades ? stats24h.lastPrice : mid,
      high24h: stats24h.high24h,
      lastPrice: stats24h.lastPrice,
      low24h: stats24h.low24h,
      priceChange24h: stats24h.priceChange24h,
      priceChangePercent24h: stats24h.priceChangePercent24h,
      volume24h: stats24h.volume24h,
    });
  }, [stats24h, orderBookData, updateMarketData]);
}
