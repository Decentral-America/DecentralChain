/**
 * Exchange — DEX spec.
 */
import { ASSETS_URL, assets, BOOK, ORDER_BOOK_URL } from '../fixtures/book';
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, visit } from '../fixtures/wallet';

const market = (amountAsset: string, amountAssetName: string, created: number) => ({
  amountAsset,
  amountAssetName,
  created,
  priceAsset: 'DCC',
  priceAssetName: 'DCC',
});

test('order book rows render from the matcher response', async ({ page, network }) => {
  test.skip(
    test.info().project.name === 'live-testnet',
    'Needs the mocked book: testnet may be empty',
  );
  network.override(ASSETS_URL, assets);
  network.override(ORDER_BOOK_URL, BOOK);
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

test('the market list renders and can be searched', async ({ page, network }) => {
  // Stats for the first requested market only: the rest have not traded.
  network.override(/\/v0\/pairs/, {
    __type: 'list',
    data: [{ __type: 'pair', data: { firstPrice: 2, lastPrice: 2.5, txsCount: 3 } }],
  });
  await createLocalWallet(page);
  await visit(page, '/desktop/dex');
  await page.getByRole('button', { name: /^change market/i }).click();
  await expect(page.getByRole('textbox', { name: 'Search markets' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Favorites' })).toBeVisible();
  await expect(page.getByRole('button', { name: /\/ DCC/ }).first()).toBeVisible();
  if (test.info().project.name !== 'live-testnet') {
    await expect(page.getByRole('dialog').getByText('2.5', { exact: true })).toBeVisible();
    await expect(page.getByRole('dialog').getByText('+25.00%')).toBeVisible();
  }
});

test('the markets page lists the matcher’s visible pairs with their 24h figures', async ({
  page,
  network,
}) => {
  test.skip(
    test.info().project.name === 'live-testnet',
    'Needs mocked markets: testnet figures change',
  );
  network.override(/\/matcher\/orderbook( |\?|$)/, {
    markets: [
      market('BUSYID', 'BUSY', 3),
      market('QUIETID', 'QUIET', 2),
      market('HIDDENID', 'E2ETestTkn', 1),
    ],
  });
  // One entry per requested pair, in order: only the first has traded.
  network.override(/\/v0\/pairs/, {
    __type: 'list',
    data: [
      { __type: 'pair', data: { firstPrice: 2, lastPrice: 2.5, txsCount: 3, volume: 12 } },
      { __type: 'pair', data: null },
    ],
  });
  await createLocalWallet(page);
  await visit(page, '/desktop/markets');
  const main = page.getByRole('main');
  await expect(main.getByText('BUSY / DCC')).toBeVisible();
  await expect(main.getByText('2.5', { exact: true })).toBeVisible();
  await expect(main.getByText('+25.00%')).toBeVisible();
  await expect(main.getByText('Vol 12 BUSY')).toBeVisible();
  await expect(main.getByText('QUIET / DCC')).toBeVisible();
  await expect(main.getByText('No trades in 24h')).toBeVisible();
  await expect(main.getByText('E2ETestTkn')).toHaveCount(0);
});

test('the order book page renders the live book for the pair in its URL', async ({
  page,
  network,
}) => {
  test.skip(
    test.info().project.name === 'live-testnet',
    'Needs the mocked book: testnet may be empty',
  );
  network.override(ASSETS_URL, assets);
  network.override(ORDER_BOOK_URL, BOOK);
  await createLocalWallet(page);
  await visit(page, '/desktop/orderbook');
  await expect(page.getByRole('combobox', { name: 'Market' })).toBeVisible();
  await expect(page).toHaveURL(/[?&]pair=/);
  await expect(page.getByTestId('ask-row')).toHaveCount(2);
  await expect(page.getByTestId('bid-row')).toHaveCount(2);
});
