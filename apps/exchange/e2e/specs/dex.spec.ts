/**
 * Exchange — DEX spec.
 */
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, visit } from '../fixtures/wallet';

/** A two-level book in matcher units, answered for whichever pair the terminal opens. */
const BOOK = {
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

/** The terminal's default pair does not exist on testnet, so its metadata is supplied here. */
const assets = (url: URL) => ({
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

test('order book rows render from the matcher response', async ({ page, network, isMobile }) => {
  test.skip(isMobile, 'ECO-21: the phone trade screen has no order book panel by default');
  test.skip(
    test.info().project.name === 'live-testnet',
    'Needs the mocked book: testnet may be empty',
  );
  network.override(/\/v0\/assets\?ids=(?!DCC)/, assets);
  network.override(/\/matcher\/orderbook\/[^/ ?]+\/[^/ ?]+( |\?|$)/, BOOK);
  await createLocalWallet(page);
  await visit(page, '/desktop/dex');
  await expect(page.getByRole('tab', { name: 'BUY' })).toBeVisible();
  await expect(page.getByText('Order book', { exact: true })).toBeVisible();
  await expect(page.getByText('The book is empty')).toHaveCount(0);
  for (const price of ['2.2', '2.1', '1.9', '1.8']) {
    await expect(
      page.getByText(new RegExp(`^${price.replace('.', '\\.')}0*$`)).first(),
    ).toBeVisible();
  }
});

test('the market list renders and can be searched', async ({ page }) => {
  await createLocalWallet(page);
  await visit(page, '/desktop/dex');
  await page.getByRole('button', { name: /^change market/i }).click();
  await expect(page.getByRole('textbox', { name: 'Search markets' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Favorites' })).toBeVisible();
  await expect(page.getByRole('button', { name: /\/ DCC/ }).first()).toBeVisible();
});

test('the markets page renders its watchlist', async ({ page }) => {
  await createLocalWallet(page);
  await visit(page, '/desktop/markets');
  await expect(page.getByRole('heading', { name: 'Watchlist' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(4);
});

test('the order book page renders both sides of its sample book', async ({ page }) => {
  await createLocalWallet(page);
  await visit(page, '/desktop/orderbook');
  await expect(page.getByRole('heading', { name: 'Sell Orders' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Buy Orders' })).toBeVisible();
  await expect(page.getByText('135.25')).toBeVisible();
});
