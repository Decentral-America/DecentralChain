/**
 * Exchange — WCAG 2 A/AA scan of the landing page and the onboarding screens.
 */
import { expect, test } from '../fixtures/network.fixture';
import { seriousWcagViolations } from '../helpers/a11y';
import { AuthPage } from '../page-objects/AuthPage';

// Entrance animations would otherwise be scanned mid-fade and report false contrast failures.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const path of ['/', '/welcome', '/create-account', '/import-account', '/sign-in']) {
  test(`${path} has no serious or critical WCAG violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading').filter({ visible: true }).first()).toBeVisible();
    await page.waitForTimeout(1500);
    // Entrance transitions can outlast the pause on a busy runner; a real violation persists.
    await expect.poll(() => seriousWcagViolations(page)).toEqual([]);
  });
}

test('the later onboarding steps have no serious or critical WCAG violations', async ({ page }) => {
  const auth = new AuthPage(page);
  await auth.gotoCreateAccount();
  await auth.continueFromIntro();
  await page.waitForTimeout(1500);
  expect(await seriousWcagViolations(page), 'phrase step').toEqual([]);
  await auth.revealPhrase();
  await auth.confirmPhraseSaved();
  await page.waitForTimeout(1500);
  expect(await seriousWcagViolations(page), 'password step').toEqual([]);
});
