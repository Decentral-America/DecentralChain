/**
 * DEX Store
 * Zustand store for managing DecentralChain DEX trading state
 * Handles trading pairs, order book, user orders, and market data
 */
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

/**
 * Trading pair representing asset pair for trading
 */
export interface TradingPair {
  amountAsset: string; // Asset being traded (amount asset ID)
  priceAsset: string; // Asset used for pricing (price asset ID)
  amountAssetName?: string; // Display name for amount asset
  priceAssetName?: string; // Display name for price asset
}

/**
 * Order in the order book or user's order history
 */
export interface Order {
  id: string;
  type: 'buy' | 'sell';
  price: string; // Price as string to maintain precision
  amount: string; // Amount as string to maintain precision
  filled?: string; // Amount filled for partially filled orders
  timestamp: number;
  status?: 'pending' | 'filled' | 'partially_filled' | 'cancelled';
}

/**
 * Order book containing bids (buy orders) and asks (sell orders)
 */
export interface OrderBook {
  bids: Order[]; // Buy orders (sorted by price descending)
  asks: Order[]; // Sell orders (sorted by price ascending)
  lastUpdate?: number; // Timestamp of last update
}

/**
 * Market data for current trading pair
 */
export interface MarketData {
  currentPrice: number;
  lastPrice: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  priceChange24h: number;
  priceChangePercent24h: number;
}

/**
 * A book level the user clicked, waiting to be copied into the order forms.
 * Plain decimal strings, never exponent notation.
 */
export interface OrderSelection {
  price: string;
  amount: string;
}

/**
 * DEX State interface
 */
interface DexState {
  // Trading pair selection
  selectedPair: TradingPair | null;
  setSelectedPair: (pair: TradingPair | null) => void;

  // Order book
  orderBook: OrderBook;
  updateOrderBook: (orderBook: OrderBook) => void;

  // Order entry: the last clicked book level
  orderSelection: OrderSelection | null;
  selectOrderBookLevel: (selection: OrderSelection) => void;
  clearOrderSelection: () => void;

  // User orders
  userOrders: Order[];
  addUserOrder: (order: Order) => void;
  removeUserOrder: (orderId: string) => void;
  updateUserOrder: (orderId: string, updates: Partial<Order>) => void;
  clearUserOrders: () => void;

  // Market data
  marketData: MarketData;
  updateMarketData: (data: Partial<MarketData>) => void;

  // Loading states
  isOrderBookLoading: boolean;
  isMarketDataLoading: boolean;
  isOrderBookError: boolean;
  setOrderBookError: (failed: boolean) => void;
  setOrderBookLoading: (loading: boolean) => void;
  setMarketDataLoading: (loading: boolean) => void;

  // Reset functionality
  reset: () => void;
}

/**
 * Initial market data state
 */
const initialMarketData: MarketData = {
  currentPrice: 0,
  high24h: 0,
  lastPrice: 0,
  low24h: 0,
  priceChange24h: 0,
  priceChangePercent24h: 0,
  volume24h: 0,
};

/**
 * Zustand DEX store with devtools middleware, explicitly scoped to development.
 *
 * `enabled` is stated rather than left to the default. Zustand only infers it
 * from `import.meta.env.MODE !== 'production'`, which is not the same signal as
 * Vite's `DEV` flag — staging and test builds run in non-production modes and
 * would otherwise connect to the Redux DevTools bridge and serialize an action
 * name on every `set`, including each order-book poll. When disabled the
 * middleware returns the bare initializer, so the wrapper costs nothing.
 */
export const useDexStore = create<DexState>()(
  devtools(
    (set) => ({
      // User order actions
      addUserOrder: (order) =>
        set(
          (state) => ({
            userOrders: [...state.userOrders, order],
          }),
          false,
          'dex/addUserOrder',
        ),

      clearOrderSelection: () => set({ orderSelection: null }, false, 'dex/clearOrderSelection'),

      clearUserOrders: () => set({ userOrders: [] }, false, 'dex/clearUserOrders'),
      isMarketDataLoading: false,
      isOrderBookError: false,
      isOrderBookLoading: false,
      marketData: initialMarketData,
      orderBook: { asks: [], bids: [] },
      orderSelection: null,

      removeUserOrder: (orderId) =>
        set(
          (state) => ({
            userOrders: state.userOrders.filter((o) => o.id !== orderId),
          }),
          false,
          'dex/removeUserOrder',
        ),

      // Reset store
      reset: () =>
        set(
          {
            isMarketDataLoading: false,
            isOrderBookError: false,
            isOrderBookLoading: false,
            marketData: initialMarketData,
            orderBook: { asks: [], bids: [] },
            orderSelection: null,
            selectedPair: null,
            userOrders: [],
          },
          false,
          'dex/reset',
        ),
      // Initial state
      selectedPair: null,

      selectOrderBookLevel: (selection) =>
        // A fresh object each time, so clicking the same level again refills the forms.
        set({ orderSelection: { ...selection } }, false, 'dex/selectOrderBookLevel'),

      setMarketDataLoading: (loading) =>
        set({ isMarketDataLoading: loading }, false, 'dex/setMarketDataLoading'),

      setOrderBookError: (failed) =>
        set({ isOrderBookError: failed }, false, 'dex/setOrderBookError'),

      // Loading state actions
      setOrderBookLoading: (loading) =>
        set({ isOrderBookLoading: loading }, false, 'dex/setOrderBookLoading'),

      // Trading pair actions
      setSelectedPair: (pair) =>
        set(
          (state) => ({
            // A level clicked on one market must not price an order on another.
            orderSelection:
              pair?.amountAsset === state.selectedPair?.amountAsset &&
              pair?.priceAsset === state.selectedPair?.priceAsset
                ? state.orderSelection
                : null,
            selectedPair: pair,
          }),
          false,
          'dex/setSelectedPair',
        ),

      // Market data actions
      updateMarketData: (data) =>
        set(
          (state) => ({
            marketData: { ...state.marketData, ...data },
          }),
          false,
          'dex/updateMarketData',
        ),

      // Order book actions
      updateOrderBook: (orderBook) =>
        set({ orderBook: { ...orderBook, lastUpdate: Date.now() } }, false, 'dex/updateOrderBook'),

      updateUserOrder: (orderId, updates) =>
        set(
          (state) => ({
            userOrders: state.userOrders.map((order) =>
              order.id === orderId ? { ...order, ...updates } : order,
            ),
          }),
          false,
          'dex/updateUserOrder',
        ),
      userOrders: [],
    }),
    { enabled: import.meta.env.DEV, name: 'DEX Store' },
  ),
);

/**
 * Selectors for efficient state access.
 *
 * These must be passed to `useDexStore(...)` rather than destructuring the
 * whole store (`const { selectedPair } = useDexStore()`). Destructuring
 * subscribes the component to *every* state change, so a single order-book
 * poll re-rendered the chart, both order forms, the pair selector, the trade
 * history and the open-orders table — none of which read the order book.
 *
 * Action selectors are included because actions are stable references: reading
 * them through a selector never triggers a re-render, whereas destructuring
 * them off the store does.
 */
export const selectSelectedPair = (state: DexState) => state.selectedPair;
export const selectOrderBook = (state: DexState) => state.orderBook;
export const selectUserOrders = (state: DexState) => state.userOrders;
export const selectMarketData = (state: DexState) => state.marketData;
export const selectIsOrderBookLoading = (state: DexState) => state.isOrderBookLoading;
export const selectIsLoading = (state: DexState) =>
  state.isOrderBookLoading || state.isMarketDataLoading;

export const selectIsOrderBookError = (state: DexState) => state.isOrderBookError;
export const selectOrderSelection = (state: DexState) => state.orderSelection;
export const selectSelectOrderBookLevel = (state: DexState) => state.selectOrderBookLevel;
export const selectClearOrderSelection = (state: DexState) => state.clearOrderSelection;
export const selectSetOrderBookLoading = (state: DexState) => state.setOrderBookLoading;
export const selectSetOrderBookError = (state: DexState) => state.setOrderBookError;

export const selectSetSelectedPair = (state: DexState) => state.setSelectedPair;
export const selectUpdateOrderBook = (state: DexState) => state.updateOrderBook;
export const selectUpdateMarketData = (state: DexState) => state.updateMarketData;
export const selectAddUserOrder = (state: DexState) => state.addUserOrder;
