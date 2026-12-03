import { expect, test } from './fixtures/network.fixture';
import { criticalA11yViolations } from './helpers/a11y';
import { expectNoHorizontalScroll } from './helpers/layout';

const pages = ['/', '/blocks', '/transaction', '/address', '/asset', '/dexpairs', '/network'];

for (const path of pages) {
  test(`${path} fits the viewport without horizontal scroll`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1, h2, main, input').filter({ visible: true }).first()).toBeVisible(
      { timeout: 15_000 },
    );
    await expectNoHorizontalScroll(page);
  });
}

test('home page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1, h2, main, input').filter({ visible: true }).first()).toBeVisible({
    timeout: 15_000,
  });
  expect(await criticalA11yViolations(page)).toEqual([]);
});
