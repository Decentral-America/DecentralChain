/**
 * Exchange — settings spec.
 */
import { expect, test } from '../fixtures/network.fixture';
import { createLocalWallet, PASSWORD, visit } from '../fixtures/wallet';

test('a changed setting persists after a reload', async ({ page, isMobile }) => {
  test.skip(isMobile, 'ECO-21: not yet adapted to the phone account hub');
  const openSettings = () => visit(page, '/desktop/settings');
  await createLocalWallet(page);
  await openSettings();
  const advanced = page.getByRole('switch', { name: 'Advanced features' });
  await expect(advanced).not.toBeChecked();
  await advanced.check();

  // A reload locks the vault, so the same password opens it again.
  await page.reload();
  await page.goto('/sign-in');
  await page.getByRole('textbox', { name: 'Password' }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/desktop/);
  await openSettings();
  await expect(advanced).toBeChecked();
});

test.describe('Settings page', () => {
  test('all setting categories visible when authenticated', async ({ page }) => {
    test.skip(!process.env.TEST_SEED, 'Full settings UI requires authenticated session');
    await page.goto('/desktop/settings');
    await expect(page.getByRole('radiogroup', { name: 'Settings sections' })).toBeVisible();
  });
});

test.describe('Settings sections — authenticated', () => {
  test('general settings section accessible', async ({ page }) => {
    test.skip(!process.env.TEST_SEED, 'Requires TEST_SEED');
    await page.goto('/desktop/settings');
    const general = page
      .getByRole('tab', { name: /general/i })
      .first()
      .or(page.getByRole('button', { name: /general/i }).first())
      .or(page.locator('text=/general/i').first());
    await expect(general).toBeVisible({ timeout: 10_000 });
  });

  test('security settings section accessible', async ({ page }) => {
    test.skip(!process.env.TEST_SEED, 'Requires TEST_SEED');
    await page.goto('/desktop/settings');
    const security = page
      .getByRole('tab', { name: /security/i })
      .first()
      .or(page.getByRole('button', { name: /security/i }).first())
      .or(page.locator('text=/security/i').first());
    await expect(security).toBeVisible({ timeout: 10_000 });
  });

  test('network settings section accessible', async ({ page }) => {
    test.skip(!process.env.TEST_SEED, 'Requires TEST_SEED');
    await page.goto('/desktop/settings');
    const network = page
      .getByRole('tab', { name: /network/i })
      .first()
      .or(page.getByRole('button', { name: /network/i }).first())
      .or(page.locator('text=/network/i').first());
    await expect(network).toBeVisible({ timeout: 10_000 });
  });

  test('language setting is accessible', async ({ page }) => {
    test.skip(!process.env.TEST_SEED, 'Requires TEST_SEED');
    await page.goto('/desktop/settings');
    const language = page
      .getByRole('tab', { name: /language/i })
      .first()
      .or(page.getByRole('button', { name: /language/i }).first())
      .or(page.locator('text=/language/i').first());
    await expect(language).toBeVisible({ timeout: 10_000 });
  });
});
