import { Alert, Box, CircularProgress } from '@mui/material';
import { ChartCandlestick, SearchX, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MobileAppBar } from '@/components/mobile/MobileAppBar';
import { AssetMark, MobileSection } from '@/components/mobile/primitives';
import { EmptyState } from '@/components/premium/EmptyState';
import { GroupedList, ListRow } from '@/components/premium/GroupedList';
import { SearchField } from '@/components/premium/SearchField';
import { useMarkets } from '@/features/dex/useMarkets';
import { selectSetSelectedPair, useDexStore } from '@/stores/dexStore';
import { mobileLayout } from '@/styles/mobileTokens';

/**
 * Mobile markets browser.
 *
 * The same rows as the desktop Markets page (`useMarkets`). Selecting a pair
 * opens it on the DEX rather than a separate mobile detail screen, so there is
 * one trading surface and one source of truth.
 */
export function MobileMarkets() {
  const navigate = useNavigate();
  const setSelectedPair = useDexStore(selectSetSelectedPair);
  const [query, setQuery] = useState('');
  const { rows, statsFailed, status } = useMarkets();

  const term = query.trim().toLowerCase().replaceAll(' ', '');
  const visible = rows.filter((row) => row.symbol.toLowerCase().replaceAll(' ', '').includes(term));

  return (
    <Box sx={{ bgcolor: 'var(--surface-ground)', minHeight: '100%' }}>
      <MobileAppBar title="Markets" subtitle="Price overview across markets." />

      <MobileSection sx={{ pb: `${mobileLayout.scrollPaddingBottom}px` }}>
        <Box sx={{ mb: 2.5 }}>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search pairs"
            label="Search trading pairs"
          />
        </Box>

        {statsFailed && rows.length > 0 ? (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Prices are unavailable right now.
          </Alert>
        ) : null}

        {status === 'loading' ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress aria-label="Loading markets" />
          </Box>
        ) : (
          <GroupedList>
            {visible.map((row) => (
              <ListRow
                key={row.id}
                leading={<AssetMark tone="accent">{row.base.slice(0, 2).toUpperCase()}</AssetMark>}
                title={row.symbol}
                subtitle={row.note}
                value={row.price}
                detail={row.changeLabel}
                detailTone={!row.change ? 'neutral' : row.change > 0 ? 'up' : 'down'}
                onClick={() => {
                  // The DEX route takes no pair in its URL; it opens the stored one.
                  setSelectedPair(row.pair);
                  void navigate('/desktop/dex');
                }}
              />
            ))}

            {visible.length === 0 &&
              (status === 'error' ? (
                <EmptyState
                  compact
                  icons={[WifiOff]}
                  title="Markets unavailable"
                  description="The market list could not be fetched. It will be retried when you reload."
                />
              ) : rows.length === 0 ? (
                <EmptyState
                  compact
                  icons={[ChartCandlestick]}
                  title="No markets"
                  description="No trading pairs are listed on this network yet."
                />
              ) : (
                <EmptyState
                  compact
                  icons={[SearchX]}
                  title="No matches"
                  description={`No pair matches “${query}”.`}
                />
              ))}
          </GroupedList>
        )}
      </MobileSection>
    </Box>
  );
}
