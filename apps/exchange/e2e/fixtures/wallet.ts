import { expect, type Page } from '@playwright/test';
import { AuthPage } from '../page-objects/AuthPage';

export const PASSWORD = 'TestPassword123!';

/**
 * Creates a throwaway wallet through the wizard and lands on the dashboard. The seed is
 * generated in the browser, holds nothing and is discarded with the context.
 */
export async function createLocalWallet(page: Page): Promise<void> {
  const auth = new AuthPage(page);
  await auth.gotoCreateAccount();
  await auth.reachPasswordStep();
  await auth.fillPassword(PASSWORD);
  await auth.confirmPassword(PASSWORD);
  await auth.createWalletBtn.click();
  await expect(page.getByRole('heading', { level: 1, name: /welcome back|^wallet$/i })).toBeVisible(
    {
      timeout: 60_000,
    },
  );
}

/** Client-side navigation: a full load would drop the in-memory unlocked session. */
export async function visit(page: Page, path: string): Promise<void> {
  await page.evaluate((to) => {
    history.pushState({}, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}
