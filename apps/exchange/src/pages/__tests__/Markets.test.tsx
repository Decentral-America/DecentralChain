/**
 * Markets, desktop and mobile: the matcher lists the pairs, data-service prices
 * them. Only the two HTTP clients are mocked, so the testnet build's real pair
 * filtering and stats parsing run.
 */
import { createTheme, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Markets } from '@/pages/Markets';
import { MobileMarkets } from '@/pages/mobile/MobileMarkets';
import { useDexStore } from '@/stores/dexStore';
import { lightTheme } from '@/styles/themes';

const matcherGet = vi.hoisted(() => vi.fn());
const dataPost = vi.hoisted(() => vi.fn());
// The test mode builds for mainnet, which has a curated list; markets come from the matcher on testnet.
vi.mock('virtual:network-config', async () => ({
  default: (await import('@/configs/testnet.json')).default,
}));
vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@/api/client');
  return { ...actual, apiClient: { post: dataPost }, matcherClient: { get: matcherGet } };
});

const market = (amountAsset: string, amountAssetName: string, created: number) => ({
  amountAsset,
  amountAssetName,
  created,
  priceAsset: 'DCC',
  priceAssetName: 'DCC',
});

const MARKETS = [
  market('BUSY', 'BUSY', 3),
  market('QUIET', 'QUIET', 2),
  market('HIDDEN', 'E2ETestTkn', 1),
];

function serveMatcher(markets: unknown[]) {
  matcherGet.mockImplementation((path: string) =>
    Promise.resolve({
      data:
        path === '/settings'
          ? { matcherPublicKey: '4oyMB8tn4aQqHFnqYdaXcDqhGbW6Ry4kV1wn6HH2n9nU' }
          : { markets },
    }),
  );
}

const PAIR_STATS = {
  data: {
    data: [
      { data: { firstPrice: 2, lastPrice: 2.5, txsCount: 3, volume: 12 } },
      // A market with no trade in the window.
      { data: null },
    ],
  },
};

function Location() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

function mount(page: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MuiThemeProvider theme={createTheme()}>
        <ThemeProvider theme={lightTheme}>
          <MemoryRouter initialEntries={['/desktop/markets']}>
            {page}
            <Location />
          </MemoryRouter>
        </ThemeProvider>
      </MuiThemeProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useDexStore.getState().reset();
  matcherGet.mockReset();
  dataPost.mockReset();
  serveMatcher(MARKETS);
  dataPost.mockResolvedValue(PAIR_STATS);
});

describe.each([
  ['desktop', <Markets key="desktop" />],
  ['mobile', <MobileMarkets key="mobile" />],
])('%s Markets', (_name, page) => {
  it('lists the visible pairs with live price, change and volume from one request', async () => {
    mount(page);

    expect(await screen.findByText('2.5')).toBeInTheDocument();
    expect(screen.getByText('BUSY / DCC')).toBeInTheDocument();
    expect(screen.getByText('+25.00%')).toBeInTheDocument();
    expect(screen.getByText('Vol 12 BUSY')).toBeInTheDocument();
    expect(dataPost).toHaveBeenCalledTimes(1);
    expect(dataPost).toHaveBeenCalledWith('/v0/pairs', {
      matcher: expect.any(String),
      pairs: ['BUSY/DCC', 'QUIET/DCC'],
    });
  });

  it('says a pair has not traded instead of showing a zero change', async () => {
    mount(page);

    expect(await screen.findByText('No trades in 24h')).toBeInTheDocument();
    expect(screen.queryByText(/0\.00%/)).not.toBeInTheDocument();
  });

  it('leaves hidden assets out', async () => {
    mount(page);

    await screen.findByText('2.5');
    expect(screen.queryByText(/E2ETestTkn/)).not.toBeInTheDocument();
  });

  it('shows loading until the matcher answers', () => {
    matcherGet.mockReturnValue(new Promise(() => {}));
    mount(page);

    expect(screen.getByRole('progressbar', { name: 'Loading markets' })).toBeInTheDocument();
    expect(screen.queryByText('No markets')).not.toBeInTheDocument();
  });

  it('says so when the matcher lists no market', async () => {
    serveMatcher([]);
    mount(page);

    expect(await screen.findByText('No markets')).toBeInTheDocument();
    expect(screen.queryByText('Markets unavailable')).not.toBeInTheDocument();
  });

  it('reports a matcher failure as an error, not as an empty list', async () => {
    matcherGet.mockRejectedValue(new Error('matcher down'));
    mount(page);

    expect(await screen.findByText('Markets unavailable')).toBeInTheDocument();
    expect(screen.queryByText('No markets')).not.toBeInTheDocument();
  });

  it('keeps the pairs and says prices are unavailable when data-service fails', async () => {
    dataPost.mockRejectedValue(new Error('data-service down'));
    mount(page);

    expect(await screen.findByText('Prices are unavailable right now.')).toBeInTheDocument();
    expect(screen.getByText('BUSY / DCC')).toBeInTheDocument();
    expect(screen.getAllByText('n/a')).toHaveLength(2);
    expect(screen.queryByText('No trades in 24h')).not.toBeInTheDocument();
  });
});

describe('mobile Markets rows', () => {
  it('opens the tapped pair on the DEX', async () => {
    mount(<MobileMarkets />);

    fireEvent.click(await screen.findByText('QUIET / DCC'));

    expect(useDexStore.getState().selectedPair?.amountAsset).toBe('QUIET');
    expect(screen.getByTestId('path')).toHaveTextContent('/desktop/dex');
  });
});
