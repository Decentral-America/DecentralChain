/**
 * Markets Page
 * The network's markets with their last price, 24h change and 24h volume.
 */
import { Alert, Box, CircularProgress } from '@mui/material';
import { ChartCandlestick, WifiOff } from 'lucide-react';
import { EmptyState } from '@/components/premium/EmptyState';
import { MarketWatchlist } from '@/components/premium/MarketWatchlist';
import { useMarkets } from '@/features/dex/useMarkets';
import { PageFrame } from '@/layouts/PageFrame';

export const Markets = () => {
  const { rows, statsFailed, status } = useMarkets();

  return (
    <PageFrame title="Markets" subtitle="Price overview across markets.">
      <Box sx={{ maxWidth: 720 }}>
        {status === 'loading' ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress aria-label="Loading markets" />
          </Box>
        ) : status === 'error' ? (
          <EmptyState
            icons={[WifiOff]}
            title="Markets unavailable"
            description="The market list could not be fetched. It will be retried when you reload."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icons={[ChartCandlestick]}
            title="No markets"
            description="No trading pairs are listed on this network yet."
          />
        ) : (
          <>
            {statsFailed ? (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Prices are unavailable right now.
              </Alert>
            ) : null}
            <MarketWatchlist
              title="All markets"
              caption="Last price and 24h change"
              rows={rows.map((row) => ({
                change: row.change,
                changeLabel: row.changeLabel,
                id: row.id,
                name: row.note,
                price: row.price,
                symbol: row.symbol,
              }))}
            />
          </>
        )}
      </Box>
    </PageFrame>
  );
};
