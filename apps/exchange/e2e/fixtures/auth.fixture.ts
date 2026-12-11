import { type Page } from '@playwright/test';
import { test as base, expect } from './network.fixture';
import { PASSWORD } from './wallet';

export const seed = (): string => {
  const value = process.env.TEST_SEED;
  if (!value) throw new Error('TEST_SEED is not set: these tests need the funded testnet account');
  return value;
};

/** Imports the account through the real import form and lands on the wallet. */
async function signIn(page: Page): Promise<void> {
  const secret = seed();
  await page.goto('/import-account');
  const field = page.getByRole('textbox', { name: 'Seed Phrase' });
  await expect(field).toBeVisible();
  // Playwright's error log quotes the filled value, so replace any failure with a plain one.
  await field.fill(secret).catch(() => {
    throw new Error('Could not fill the seed phrase field');
  });
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/Account Name/).fill('e2e');
  await page.getByRole('button', { name: 'Import Wallet' }).click();
  // A failed assertion snapshots the page, which may still show the seed: drop its error too.
  await expect(page.getByRole('heading', { level: 1, name: /welcome back|^wallet$/i }))
    .toBeVisible({ timeout: 60_000 })
    .catch(() => {
      throw new Error('Import did not reach the wallet');
    });
}

export const test = base.extend<{ signedInPage: Page }>({
  signedInPage: async ({ page }, use) => {
    await signIn(page);
    await use(page);
  },
});

export { expect };
