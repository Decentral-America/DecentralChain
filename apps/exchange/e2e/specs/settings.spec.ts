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

test.describe('Settings sections — signed in', () => {
  test('every section opens', async ({ page, isMobile }) => {
    test.skip(isMobile, 'ECO-21: not yet adapted to the phone account hub');
    await createLocalWallet(page);
    await visit(page, '/desktop/settings');
    const sections = page.getByRole('radiogroup', { name: 'Settings sections' });
    for (const name of ['General', 'Security', 'Backup', 'Network', 'Language', 'Theme', 'Info']) {
      const section = sections.getByRole('radio', { name });
      await section.click();
      await expect(section).toBeChecked();
    }
  });
});
