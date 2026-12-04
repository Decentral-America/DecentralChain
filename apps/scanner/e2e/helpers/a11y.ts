import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';

/** Runs an axe scan of the current page and returns the ids of critical violations. */
export async function criticalA11yViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter((v) => v.impact === 'critical').map((v) => v.id);
}
