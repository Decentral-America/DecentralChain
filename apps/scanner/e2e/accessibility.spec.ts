import { test as unmockedTest } from '@playwright/test';
import { expect, test } from './fixtures/network.fixture';
import { seriousA11yViolations } from './helpers/a11y';
import { pageRoutes } from './helpers/routes';

const pages = ['/', '/blocks', '/transaction', '/address', '/asset', '/dexpairs', '/network'];

for (const path of pages) {
  test(`${path} has a page title`, async ({ page }) => {
    await page.goto(path);
    const title = await page.title();
    expect(title.trim().length).toBeGreaterThan(0);
    expect(title).not.toBe('undefined');
  });
}

test('navigation links have accessible text', async ({ page }) => {
  await page.goto('/');
  const navLinks = page.locator('nav a, [role="navigation"] a');
  const count = await navLinks.count();
  if (count > 0) {
    for (let i = 0; i < count; i++) {
      const link = navLinks.nth(i);
      const text = await link.textContent();
      const ariaLabel = await link.getAttribute('aria-label');
      // Each nav link must have either text content or aria-label
      const hasAccessibleText =
        (text?.trim().length ?? 0) > 0 || (ariaLabel?.trim().length ?? 0) > 0;
      expect(hasAccessibleText, `Nav link ${i} has no accessible text`).toBe(true);
    }
  }
});

test('route list covers every page route', () => {
  expect(pageRoutes).toHaveLength(22);
});

for (const language of ['en', 'es']) {
  for (const path of pageRoutes) {
    // Not mocked: network.json has no recordings for the whole route list.
    unmockedTest(
      `${path} has no serious or critical axe violations (${language})`,
      async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('language', value), language);
        await page.goto(path);
        // The language switches after hydration, so this also waits for the app to be interactive.
        await expect(page.locator('html')).toHaveAttribute('lang', language, { timeout: 15_000 });
        await expect(page.locator('main h1, main h2, main input').first()).toBeVisible({
          timeout: 15_000,
        });
        expect(await seriousA11yViolations(page)).toEqual([]);
        await expect(
          page.locator('svg.lucide:not([aria-hidden="true"]):not([aria-label])'),
        ).toHaveCount(0);
      },
    );
  }
}
