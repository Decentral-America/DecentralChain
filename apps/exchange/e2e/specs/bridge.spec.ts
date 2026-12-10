/**
 * Exchange — bridge spec.
 */
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, visit } from '../fixtures/wallet';

test.describe('Bridge page', () => {
  test('a testnet build offers no mainnet-only route', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await createLocalWallet(page);
    await visit(page, '/desktop/bridge');
    await expect(page.getByRole('radio', { name: /solana/i })).toBeDisabled();
    await page.getByRole('radio', { name: 'Withdraw to External' }).click();
    await expect(
      page.getByText('Gateway assets are not configured for this network'),
    ).toBeVisible();
    expect(errors.filter((e) => !e.includes('ResizeObserver loop'))).toEqual([]);
  });

  test('deposit/withdraw options visible when authenticated', async ({ page }) => {
    // Bridge transfers exist on mainnet only, and the suite builds for testnet.
    test.skip(process.env.E2E_NETWORK !== 'mainnet', 'Bridge transfers are mainnet-only');
    await page.goto('/desktop/bridge');
    await page.waitForLoadState('domcontentloaded');
    const depositWithdraw = page
      .getByRole('tab', { name: /deposit|withdraw/i })
      .first()
      .or(page.getByRole('button', { name: /deposit|withdraw/i }).first())
      .or(page.locator('text=/deposit|withdraw/i').first());
    await expect(depositWithdraw).toBeVisible({ timeout: 15_000 });
  });
});

test.describe('Additional exchange pages', () => {
  for (const [path, title] of [
    ['analytics', 'Analytics'],
    ['messages', 'Messages'],
    ['create-token', 'Create token'],
  ] as const) {
    test(`/desktop/${path} renders its heading`, async ({ page }) => {
      await createLocalWallet(page);
      await visit(page, `/desktop/${path}`);
      await expect(
        page.getByRole('heading', { level: 1, name: new RegExp(title, 'i') }),
      ).toBeVisible();
    });
  }
});
