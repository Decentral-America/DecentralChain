/** A two-level book and the asset metadata it needs, for specs that trade on a mocked market. */

/** A two-level book in matcher units, answered for whichever pair the terminal opens. */
export const BOOK = {
  asks: [
    { amount: 300000000, price: 210000000 },
    { amount: 500000000, price: 220000000 },
  ],
  bids: [
    { amount: 400000000, price: 190000000 },
    { amount: 600000000, price: 180000000 },
  ],
  timestamp: 0,
};

export const ASSETS_URL = /\/v0\/assets\?ids=(?!DCC)/;
export const ORDER_BOOK_URL = /\/matcher\/orderbook\/[^/ ?]+\/[^/ ?]+( |\?|$)/;

/** The terminal's default pair does not exist on testnet, so its metadata is supplied here. */
export const assets = (url: URL) => ({
  __type: 'list',
  data: url.searchParams.getAll('ids').map((id) => ({
    __type: 'asset',
    data: {
      description: '',
      hasScript: false,
      height: 1,
      id,
      minSponsoredFee: null,
      name: `Asset ${id.slice(0, 4)}`,
      precision: 8,
      quantity: 100000000000,
      reissuable: false,
      sender: '31TayDxQeiDMSi4eiXHLp1C1p6WuGHPaNQS',
      ticker: null,
      timestamp: '2024-01-01T00:00:00.000Z',
    },
  })),
});
