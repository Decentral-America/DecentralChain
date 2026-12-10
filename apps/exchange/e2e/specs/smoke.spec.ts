/**
 * Exchange — smoke spec: every public route shows its own content, every protected route
 * sends a signed-out visitor to the landing page.
 */

import { type Page } from '../fixtures/network.fixture';
import { expect, test } from '../fixtures/network.fixture';

const heading = (name: RegExp) => (page: Page) => page.getByRole('heading', { name }).first();

const publicRoutes: Array<[string, (page: Page) => ReturnType<Page['locator']>]> = [
  ['/', heading(/future of decentralized finance/i)],
  ['/welcome', heading(/decentralchain wallet/i)],
  ['/signup', (page) => page.locator('input, button').first()],
  ['/create-account', (page) => page.getByTestId('wizard-step-area')],
  ['/signin', heading(/^welcome back$/i)],
  ['/sign-in', heading(/^welcome back$/i)],
  ['/import-account', (page) => page.getByRole('textbox', { name: /seed phrase/i })],
  ['/save-seed', heading(/no accounts found/i)],
  ['/restore-backup', heading(/restore from backup/i)],
  ['/import/ledger', heading(/security with ledger/i)],
];

const protectedRoutes = [
  '/desktop/wallet',
  '/desktop/wallet/portfolio',
  '/desktop/wallet/transactions',
  '/desktop/wallet/leasing',
  '/desktop/wallet/aliases',
  '/desktop/wallet/account-manager',
  '/desktop/dex',
  '/desktop/settings',
  '/desktop/bridge',
  '/desktop/markets',
  '/desktop/orderbook',
  '/desktop/analytics',
  '/desktop/messages',
  '/desktop/create-token',
];

const unexpected = (errors: string[]) =>
  errors.filter(
    (e) => !e.includes('ResizeObserver loop') && !e.includes('Non-Error promise rejection'),
  );

test.describe('Route smoke — public routes', () => {
  for (const [route, content] of publicRoutes) {
    test(`${route} shows its content`, async ({ page }) => {
      await page.goto(route);
      await expect(content(page)).toBeVisible();
    });
  }
});

test.describe('Route smoke — protected routes', () => {
  for (const route of [...protectedRoutes, '/this-route-xyz-does-not-exist']) {
    test(`${route} sends a signed-out visitor to the landing page`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/localhost:\d+\/$/);
      await expect(heading(/future of decentralized finance/i)(page)).toBeVisible();
    });
  }
});

test.describe('Console errors', () => {
  test('no unhandled JS errors on landing page', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/');
    await expect(heading(/future of decentralized finance/i)(page)).toBeVisible();
    expect(unexpected(errors)).toEqual([]);
  });
});
