import { type Page } from '@playwright/test';
import { expect, test } from './fixtures/network.fixture';

test.use({ viewport: { height: 740, width: 375 } });

/** Opens the menu. Retries because a click can land before hydration. */
async function openMenu(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Mobile navigation' });
  const button = page.getByRole('button', { name: 'Toggle navigation menu' });
  await expect(async () => {
    if (!(await dialog.isVisible())) await button.click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  return { button, dialog };
}

test('menu opens as a fullscreen dialog', async ({ page }) => {
  await page.goto('/');
  const { dialog } = await openMenu(page);
  expect(await dialog.boundingBox()).toEqual({ height: 740, width: 375, x: 0, y: 0 });
});

test('focus stays inside the open menu', async ({ page }) => {
  await page.goto('/');
  const { dialog } = await openMenu(page);
  const focusInside = () => dialog.evaluate((node) => node.contains(document.activeElement));
  const stops = (await dialog.locator('a, button').count()) + 2;
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < stops; i++) {
      await page.keyboard.press(key);
      expect(await focusInside()).toBe(true);
    }
  }
});

test('Escape closes the menu and returns focus to its button', async ({ page }) => {
  await page.goto('/');
  const { button, dialog } = await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test('choosing a route navigates and closes the menu', async ({ page }) => {
  await page.goto('/');
  const { dialog } = await openMenu(page);
  await dialog.getByRole('link', { name: 'Blocks' }).click();
  await expect(page).toHaveURL(/\/blocks$/);
  await expect(dialog).toBeHidden();
});
