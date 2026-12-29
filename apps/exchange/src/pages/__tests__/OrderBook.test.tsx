/**
 * Order book page: the pair comes from the URL, the rows from the matcher.
 */
import { createTheme, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderBook } from '@/pages/OrderBook';
import { useDexStore } from '@/stores/dexStore';
import { lightTheme } from '@/styles/themes';

const getOrderBook = vi.hoisted(() => vi.fn());
const getCandles = vi.hoisted(() => vi.fn());
const markets = vi.hoisted(() => ({
  current: {
    defaultPair: null as unknown,
    error: null as Error | null,
    isLoading: false,
    pairs: [] as unknown[],
  },
}));
vi.mock('data-service', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('data-service');
  return { ...actual, api: { matcher: { getOrderBook } } };
});
vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@/api/client');
  return { ...actual, apiClient: { get: getCandles } };
});
vi.mock('@/features/dex/useAvailablePairs', () => ({
  useAvailablePairs: () => markets.current,
}));

const FIRST = {
  amountAsset: 'AAA',
  amountAssetName: 'ONE',
  priceAsset: 'DCC',
  priceAssetName: 'DCC',
};
const SECOND = { ...FIRST, amountAsset: 'BBB', amountAssetName: 'TWO' };
const LISTED = { defaultPair: FIRST, error: null, isLoading: false, pairs: [FIRST, SECOND] };

const tokens = (value: number) => ({ getTokens: () => ({ toNumber: () => value }) });
const response = (amountAsset: string, asks: number[], bids: number[]) => {
  const level = (price: number) => ({ amount: tokens(1), price: tokens(price) });
  return {
    asks: asks.map(level),
    bids: bids.map(level),
    pair: { amountAsset: { id: amountAsset }, priceAsset: { id: 'DCC' } },
  };
};

function Location() {
  return <output data-testid="search">{useLocation().search}</output>;
}

function mount(url = '/desktop/orderbook') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MuiThemeProvider theme={createTheme()}>
        <ThemeProvider theme={lightTheme}>
          <MemoryRouter initialEntries={[url]}>
            <OrderBook />
            <Location />
          </MemoryRouter>
        </ThemeProvider>
      </MuiThemeProvider>
    </QueryClientProvider>,
  );
}

const prices = (side: 'ask' | 'bid') =>
  screen.queryAllByTestId(`${side}-row`).map((row) => row.children[1]?.textContent);

const urlPair = () =>
  new URLSearchParams(screen.getByTestId('search').textContent ?? '').get('pair');

beforeEach(() => {
  useDexStore.getState().reset();
  markets.current = LISTED;
  getCandles.mockReset();
  getCandles.mockResolvedValue({ data: { data: [] } });
  getOrderBook.mockReset();
  getOrderBook.mockImplementation((amountAsset: string) =>
    Promise.resolve(
      amountAsset === 'AAA' ? response('AAA', [11], [10]) : response('BBB', [22], [21]),
    ),
  );
});

describe('Order book page', () => {
  it('opens the default pair, shows only what the matcher sent and records it in the URL', async () => {
    mount();

    expect(await screen.findByTestId('ask-row')).toBeInTheDocument();
    expect(prices('ask')).toEqual(['11']);
    expect(prices('bid')).toEqual(['10']);
    expect(getOrderBook).toHaveBeenLastCalledWith('AAA', 'DCC');
    expect(urlPair()).toBe('AAA/DCC');
    expect(useDexStore.getState().selectedPair).toEqual(FIRST);
  });

  it('requests the other book when the pair is switched', async () => {
    mount();
    await screen.findByTestId('ask-row');

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Market' }));
    fireEvent.click(within(screen.getByRole('listbox')).getByText('TWO/DCC'));

    await waitFor(() => expect(prices('ask')).toEqual(['22']));
    expect(prices('ask')).toEqual(['22']);
    expect(prices('bid')).toEqual(['21']);
    expect(getOrderBook).toHaveBeenLastCalledWith('BBB', 'DCC');
    expect(urlPair()).toBe('BBB/DCC');
  });

  it('does not show the previous pair’s last price while the next one has none', async () => {
    getCandles.mockImplementation((path: string) =>
      path.includes('/AAA/')
        ? Promise.resolve({
            data: {
              data: [{ data: { close: 7, high: 7, low: 7, open: 7, txsCount: 1, volume: 1 } }],
            },
          })
        : new Promise(() => {}),
    );
    mount();
    expect(await screen.findByText('7')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Market' }));
    fireEvent.click(within(screen.getByRole('listbox')).getByText('TWO/DCC'));

    await waitFor(() => expect(prices('ask')).toEqual(['22']));
    expect(screen.queryByText('7')).not.toBeInTheDocument();
  });

  it('opens the pair named in the URL over the one the store holds', async () => {
    useDexStore.getState().setSelectedPair(FIRST);
    mount('/desktop/orderbook?pair=BBB%2FDCC');

    await waitFor(() => expect(prices('ask')).toEqual(['22']));
    expect(getOrderBook).not.toHaveBeenCalledWith('AAA', 'DCC');
  });

  it('replaces an unlisted pair in the URL with the default', async () => {
    mount('/desktop/orderbook?pair=ZZZ%2FDCC');

    await screen.findByTestId('ask-row');
    expect(urlPair()).toBe('AAA/DCC');
    expect(getOrderBook).not.toHaveBeenCalledWith('ZZZ', 'DCC');
  });

  it('shows no price at all for an empty book', async () => {
    getOrderBook.mockResolvedValue(response('AAA', [], []));
    mount();

    expect(await screen.findByText('The book is empty')).toBeInTheDocument();
    expect(screen.queryByTestId('ask-row')).not.toBeInTheDocument();
    expect(screen.queryByTestId('bid-row')).not.toBeInTheDocument();
  });

  it('shows loading while the markets load, without touching the URL', () => {
    markets.current = { defaultPair: null, error: null, isLoading: true, pairs: [] };
    mount('/desktop/orderbook?pair=BBB%2FDCC');

    expect(screen.getByRole('status', { name: 'Loading order book' })).toBeInTheDocument();
    expect(urlPair()).toBe('BBB/DCC');
    expect(getOrderBook).not.toHaveBeenCalled();
  });

  it('says the book is unavailable when the matcher is down', async () => {
    getOrderBook.mockRejectedValue(new Error('matcher down'));
    mount();

    // The hook retries twice, one and two seconds apart, before reporting failure.
    expect(
      await screen.findByText('Order book unavailable', {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText('The book is empty')).not.toBeInTheDocument();
  });

  it('says the book is unavailable when the market list cannot be fetched', async () => {
    markets.current = {
      defaultPair: null,
      error: new Error('matcher down'),
      isLoading: false,
      pairs: [],
    };
    mount();

    expect(await screen.findByText('Order book unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('says so when the network lists no markets', () => {
    markets.current = { defaultPair: null, error: null, isLoading: false, pairs: [] };
    mount();

    expect(screen.getByText('No markets')).toBeInTheDocument();
  });
});
