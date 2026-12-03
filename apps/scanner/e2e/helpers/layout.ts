import { expect, type Page } from '@playwright/test';

/** Fails when the document is wider than the viewport, i.e. the page scrolls sideways. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      { message: 'scrollWidth must not exceed clientWidth' },
    )
    .toBeLessThanOrEqual(0);
}
