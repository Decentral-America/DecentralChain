/**
 * Exchange — landing page spec.
 */
import { expect, test } from '../fixtures/network.fixture';

test.describe('Landing page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('renders the hero and the feature sections', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /future of decentralized finance/i,
    );
    await expect(page.getByRole('heading', { name: /trade on the order book/i })).toBeAttached();
  });

  test('the create button opens the wallet wizard', async ({ page }) => {
    await page
      .getByRole('button', { name: /create your wallet/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/create-account/);
    await expect(page.getByTestId('wizard-step-area')).toBeVisible();
  });

  test('the existing-wallet button leaves for sign-in or import', async ({ page }) => {
    await page
      .getByRole('button', { name: /i already have one/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/(sign-?in|import)/);
    await expect(page.locator('input, textarea').first()).toBeVisible();
  });
});

test('ECO-111 deliberate failure (exchange)', async () => {
  const value: number = 1;
  if (value === 1) throw new Error('deliberate failure to prove the gate (ECO-111)');
});
