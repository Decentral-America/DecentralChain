/**
 * Order Book Page
 * The live book for one market, chosen here and kept in the URL (`?pair=`).
 */
import { Box, Card, MenuItem, Stack, TextField } from '@mui/material';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { PanelEmpty } from '@/features/dex/PanelEmpty';
import { OrderBookPanel } from '@/features/dex/terminal/OrderBookPanel';
import { useAvailablePairs } from '@/features/dex/useAvailablePairs';
import { useMarketFeed } from '@/features/dex/useMarketFeed';
import { PageFrame } from '@/layouts/PageFrame';
import {
  selectSelectedPair,
  selectSetSelectedPair,
  type TradingPair,
  useDexStore,
} from '@/stores/dexStore';

/** Base58 asset ids never contain a slash, so it separates the two safely. */
const pairKey = (pair: TradingPair) => `${pair.amountAsset}/${pair.priceAsset}`;

const pairLabel = (pair: TradingPair) =>
  `${pair.amountAssetName || pair.amountAsset}/${pair.priceAssetName || pair.priceAsset}`;

export const OrderBook = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const storedPair = useDexStore(selectSelectedPair);
  const setSelectedPair = useDexStore(selectSetSelectedPair);
  const { defaultPair, error: pairsError, isLoading: pairsLoading, pairs } = useAvailablePairs();

  // The URL decides; without a listed pair there, stay on the market the
  // trader already had open, then fall back to the default.
  const requested = searchParams.get('pair');
  const pair =
    pairs.find((p) => pairKey(p) === requested) ??
    pairs.find((p) => storedPair !== null && pairKey(p) === pairKey(storedPair)) ??
    defaultPair;
  const selectedKey = pair ? pairKey(pair) : '';

  useEffect(() => {
    if (pair) setSelectedPair(pair);
  }, [pair, setSelectedPair]);

  useEffect(() => {
    if (!selectedKey || requested === selectedKey) return;
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set('pair', selectedKey);
        return next;
      },
      { replace: true },
    );
  }, [requested, selectedKey, setSearchParams]);

  useMarketFeed(pair, { pairsError, pairsLoading });

  const noMarkets = !pairsLoading && !pairsError && pairs.length === 0;

  return (
    <PageFrame title="Order book" subtitle="Live order book and market depth.">
      {/* In the body, not the frame's actions: the mobile shell drops those. */}
      <Stack spacing={2}>
        {pair ? (
          <TextField
            select
            label="Market"
            size="small"
            value={selectedKey}
            onChange={(event) => {
              const next = new URLSearchParams(searchParams);
              next.set('pair', event.target.value);
              setSearchParams(next);
            }}
            sx={{ alignSelf: 'flex-start', minWidth: 220 }}
          >
            {pairs.map((p) => (
              <MenuItem key={pairKey(p)} value={pairKey(p)}>
                {pairLabel(p)}
              </MenuItem>
            ))}
          </TextField>
        ) : null}
        <Card>
          {/* The book scrolls each side itself, so it needs a definite height. */}
          <Box sx={{ display: 'flex', flexDirection: 'column', height: 640 }}>
            {noMarkets ? (
              <PanelEmpty
                title="No markets"
                description="No trading pairs are listed on this network yet."
              />
            ) : (
              <OrderBookPanel />
            )}
          </Box>
        </Card>
      </Stack>
    </PageFrame>
  );
};
