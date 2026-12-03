import { expect, test } from '@playwright/test';
import { criticalA11yViolations } from './helpers/a11y';
import { expectNoHorizontalScroll } from './helpers/layout';
import { pageRoutes } from './helpers/routes';

test('route list covers every page route', () => {
  expect(pageRoutes).toHaveLength(22);
});

for (const width of [320, 375]) {
  for (const path of pageRoutes) {
    test(`${path} fits a ${width}px viewport without horizontal scroll`, async ({ page }) => {
      await page.setViewportSize({ height: 812, width });
      await page.goto(path);
      await expect(
        page.locator('h1, h2, main, input').filter({ visible: true }).first(),
      ).toBeVisible({ timeout: 15_000 });
      await page.waitForLoadState('load');
      await expectNoHorizontalScroll(page);
    });
  }
}

test('home page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1, h2, main, input').filter({ visible: true }).first()).toBeVisible({
    timeout: 15_000,
  });
  expect(await criticalA11yViolations(page)).toEqual([]);
});
