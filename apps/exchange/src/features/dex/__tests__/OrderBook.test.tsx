import { createTheme, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDexStore } from '@/stores/dexStore';
import { lightTheme } from '@/styles/themes';

const getOrderBook = vi.hoisted(() => vi.fn());
vi.mock('data-service', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('data-service');
  return { ...actual, api: { matcher: { getOrderBook } } };
});
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: false, user: null }),
}));
vi.mock('@/hooks/useBalanceWatcher', () => ({ useBalanceWatcher: () => ({ balances: null }) }));
vi.mock('@/hooks/useTransactionSigning', () => ({
  useTransactionSigning: () => ({
    clearError: () => {},
    error: null,
    isSigning: false,
    signOrder: vi.fn(),
  }),
}));
vi.mock('@/features/dex/useAvailablePairs', () => ({
  useAvailablePairs: () => ({ defaultPair: null, error: null, isLoading: false, pairs: [PAIR] }),
}));
vi.mock('@/features/dex/TradingViewChart', () => ({ TradingViewChart: () => null }));
vi.mock('@/features/dex/terminal/BottomTabs', () => ({ BottomTabs: () => null }));
vi.mock('@/features/dex/terminal/MarketSearchDialog', () => ({ MarketSearchDialog: () => null }));
vi.mock('@/features/dex/terminal/OrderPanel', () => ({ OrderPanel: () => null }));

import { Dex } from '@/pages/Dex/Dex';
import { BuyOrderForm } from '../BuyOrderForm';
import { OrderBook } from '../OrderBook';
import { SellOrderForm } from '../SellOrderForm';

const PAIR = { amountAsset: 'AAA', priceAsset: 'DCC' };

const level = (type: 'buy' | 'sell', price: number, amount: number, i: number) => ({
  amount: String(amount),
  id: `${type}-${i}`,
  price: String(price),
  timestamp: 0,
  type,
});

/** Asks ascending and bids descending, the way the matcher sends them. */
const book = (asks: Array<[number, number]>, bids: Array<[number, number]>) => ({
  asks: asks.map(([p, a], i) => level('sell', p, a, i)),
  bids: bids.map(([p, a], i) => level('buy', p, a, i)),
});

function mount(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MuiThemeProvider theme={createTheme()}>
        <ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>
      </MuiThemeProvider>
    </QueryClientProvider>,
  );
}

/** The amount, price and sum cells of every row on one side, in document order. */
const rows = (side: 'ask' | 'bid') =>
  screen
    .getAllByTestId(`${side}-row`)
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

beforeEach(() => {
  useDexStore.getState().reset();
  getOrderBook.mockReset();
});

describe('OrderBook rows', () => {
  it('lists the best ask first and paints the asks bottom-up, onto the spread', () => {
    useDexStore.getState().updateOrderBook(
      book(
        [
          [11, 1],
          [12, 2],
          [13, 3],
        ],
        [[10, 1]],
      ),
    );
    mount(<OrderBook />);

    expect(rows('ask').map((r) => r[1])).toEqual(['11', '12', '13']);
    const side = screen.getAllByTestId('ask-row')[0]?.parentElement as HTMLElement;
    expect(getComputedStyle(side).flexDirection).toBe('column-reverse');
    expect(side.firstElementChild).toHaveTextContent('11');
  });

  it('keeps the best levels when a side is deeper than the 80 it draws', () => {
    const asks = Array.from({ length: 120 }, (_, i): [number, number] => [1000 + i, 1]);
    const bids = Array.from({ length: 120 }, (_, i): [number, number] => [999 - i, 1]);
    useDexStore.getState().updateOrderBook(book(asks, bids));
    mount(<OrderBook />);

    const askPrices = rows('ask').map((r) => r[1]);
    expect(askPrices).toHaveLength(80);
    expect(askPrices[0]).toBe('1,000');
    expect(askPrices.at(-1)).toBe('1,079');
    const bidPrices = rows('bid').map((r) => r[1]);
    expect(bidPrices).toHaveLength(80);
    expect(bidPrices[0]).toBe('999');
  });

  it('adds up Sum from the best price outwards on both sides', () => {
    useDexStore.getState().updateOrderBook(
      book(
        [
          [11, 1],
          [12, 2],
          [13, 3],
        ],
        [
          [10, 4],
          [9, 5],
        ],
      ),
    );
    mount(<OrderBook />);

    expect(rows('ask').map((r) => r[2])).toEqual(['11', '35', '74']);
    expect(rows('bid').map((r) => r[2])).toEqual(['40', '85']);
  });
});

describe('OrderBook click-to-fill', () => {
  const fields = () => ({
    amount: screen.getByLabelText(/^Amount \(/) as HTMLInputElement,
    price: screen.getByLabelText(/^Price \(/) as HTMLInputElement,
  });

  it.each([
    ['buy', BuyOrderForm],
    ['sell', SellOrderForm],
  ])('fills price and amount in the %s form, over the market auto-fill', (_side, Form) => {
    const store = useDexStore.getState();
    store.setSelectedPair(PAIR);
    store.updateMarketData({ currentPrice: 10.5 });
    store.updateOrderBook(book([[11, 2]], [[0.0000001, 4]]));
    mount(
      <>
        <OrderBook />
        <Form />
      </>,
    );
    expect(fields().price.value).toBe('10.50000000');

    fireEvent.click(screen.getByTestId('ask-row'));
    expect(fields().price.value).toBe('11');
    expect(fields().amount.value).toBe('2');

    // Plain decimals, never 1e-7.
    fireEvent.click(screen.getByTestId('bid-row'));
    expect(fields().price.value).toBe('0.0000001');
    expect(fields().amount.value).toBe('4');
  });

  it('forgets the clicked level when the market changes', () => {
    const store = useDexStore.getState();
    store.setSelectedPair(PAIR);
    store.selectOrderBookLevel({ amount: '2', price: '11' });
    store.setSelectedPair({ ...PAIR });
    expect(useDexStore.getState().orderSelection).not.toBeNull();
    store.setSelectedPair({ amountAsset: 'BBB', priceAsset: 'DCC' });
    expect(useDexStore.getState().orderSelection).toBeNull();
  });
});

describe('OrderBook loading and error states', () => {
  it('shows loading, then an error distinct from an empty book when the fetch fails', async () => {
    getOrderBook.mockRejectedValue(new Error('matcher down'));
    useDexStore.getState().setSelectedPair(PAIR);
    // The previous market's levels must not survive a failed fetch.
    useDexStore.getState().updateOrderBook(book([[11, 1]], [[10, 1]]));
    mount(<Dex />);

    expect(await screen.findByRole('status', { name: 'Loading order book' })).toBeInTheDocument();
    // The hook retries twice, one and two seconds apart, before reporting failure.
    expect(
      await screen.findByText('Order book unavailable', {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText('The book is empty')).not.toBeInTheDocument();
    expect(useDexStore.getState().orderBook.asks).toEqual([]);
  });

  it('says the book is empty when the fetch succeeds with no orders', async () => {
    getOrderBook.mockResolvedValue({
      asks: [],
      bids: [],
      pair: { amountAsset: { id: 'AAA' }, priceAsset: { id: 'DCC' } },
    });
    useDexStore.getState().setSelectedPair(PAIR);
    mount(<Dex />);

    await waitFor(() => expect(screen.getByText('The book is empty')).toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
