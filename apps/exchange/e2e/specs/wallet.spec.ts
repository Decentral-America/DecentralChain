/**
 * Exchange — wallet spec: each wallet screen renders for a freshly created, empty wallet.
 */
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, visit } from '../fixtures/wallet';

test.beforeEach(async ({ page }) => {
  await createLocalWallet(page);
});

test('the dashboard shows an empty balance and the quick actions', async ({ page, isMobile }) => {
  const main = page.getByRole('main');
  // The phone balance is a digit roller, so its text cannot be matched as a number.
  if (isMobile) await expect(main.getByText('Available balance')).toBeVisible();
  else await expect(main.getByText(/0 assets · 0 aliases/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No assets yet' })).toBeVisible();
  // Phones have no "Quick actions" group; the same buttons sit under the balance.
  const actions = isMobile ? main : page.getByRole('group', { name: 'Quick actions' });
  await expect(actions.getByRole('button', { name: 'Send' }).first()).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Receive' }).first()).toBeVisible();
});

test('the portfolio lists no assets', async ({ page, isMobile }) => {
  await visit(page, '/desktop/wallet/portfolio');
  await expect(page.getByRole('heading', { level: 1, name: 'Portfolio' })).toBeVisible();
  const empty = isMobile ? /no assets yet/i : /your wallet is empty/i;
  await expect(page.getByRole('heading', { name: empty })).toBeVisible();
});

test('the transaction history shows its empty state', async ({ page, network }) => {
  network.override(/\/transactions\/address\//, [[]]);
  await visit(page, '/desktop/wallet/transactions');
  await expect(page.getByRole('heading', { name: /no transactions yet/i })).toBeVisible();
});

test('a lease cannot be started with nothing to lease', async ({ page }) => {
  await visit(page, '/desktop/wallet/leasing');
  await expect(page.getByRole('heading', { name: 'Start a lease' })).toBeVisible();
  await expect(page.getByRole('button', { name: /hold to start lease/i })).toBeDisabled();
});

test('the aliases screen shows the new address and no aliases', async ({ page }) => {
  await visit(page, '/desktop/wallet/aliases');
  await expect(page.getByRole('main').locator('code')).toHaveText(/^3[1-9A-HJ-NP-Za-km-z]{34}$/);
  await expect(page.getByRole('heading', { name: /no aliases yet/i })).toBeVisible();
});

test('the account manager lists the one account', async ({ page, isMobile }) => {
  await visit(page, '/desktop/wallet/account-manager');
  const only = isMobile ? 'No other accounts in your vault' : '1 wallet in your vault';
  await expect(page.getByText(only)).toBeVisible();
});

test('the phone menu opens the account manager', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu sheet exists only at phone widths');
  await visit(page, '/desktop/wallet');
  await page.getByRole('button', { name: 'Profile and more' }).click();
  await page.getByRole('button', { name: /account manager/i }).click();
  await expect(page).toHaveURL(/\/desktop\/wallet\/account-manager$/);
  await expect(page.getByText('No other accounts in your vault')).toBeVisible();
});
