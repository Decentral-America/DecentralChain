import { ASSETS_URL, assets, BOOK, ORDER_BOOK_URL } from '../fixtures/book';
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, visit } from '../fixtures/wallet';
import { criticalA11yViolations } from '../helpers/a11y';
import { expectNoHorizontalScroll } from '../helpers/layout';

const pages = ['/', '/signin', '/import-account', '/create-account'];

for (const path of pages) {
  test(`${path} fits the viewport without horizontal scroll`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1, h2, main, input').filter({ visible: true }).first()).toBeVisible(
      { timeout: 15_000 },
    );
    await expectNoHorizontalScroll(page);
  });
}

test('landing page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1, h2, main, input').filter({ visible: true }).first()).toBeVisible({
    timeout: 15_000,
  });
  expect(await criticalA11yViolations(page)).toEqual([]);
});

test.describe('trading at 390 px', () => {
  test.use({ viewport: { height: 844, width: 390 } });

  test('the order book and order form are on screen and a level fills the form', async ({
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
    await visit(page, '/desktop/dex');

    const asks = page.getByTestId('ask-row');
    await expect(asks).toHaveCount(2);
    // Best ask (2.1) on the spread, the next one above it.
    const bestAsk = asks.filter({ hasText: '2.1' });
    await bestAsk.scrollIntoViewIfNeeded();
    await expect(bestAsk).toBeInViewport();
    const best = await bestAsk.boundingBox();
    const next = await asks.filter({ hasText: '2.2' }).boundingBox();
    const spread = await page.getByText('Last Price').boundingBox();
    if (!best || !next || !spread) throw new Error('The book is not laid out');
    expect(best.height).toBeLessThan(30);
    expect(next.y).toBeLessThan(best.y);
    expect(best.y + best.height).toBeLessThanOrEqual(spread.y + 1);
    expect(spread.y - (best.y + best.height)).toBeLessThan(best.height);

    await bestAsk.click();
    const price = page.getByLabel(/^Price \(/);
    await price.scrollIntoViewIfNeeded();
    await expect(price).toBeInViewport({ ratio: 1 });
    await expect(price).toHaveValue('2.1');
    await expect(page.getByLabel(/^Amount \(/)).toHaveValue('3');
    await expect(page.getByRole('tab', { name: 'BUY' })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
