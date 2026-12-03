import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';

/** Runs an axe scan of the current page and returns the ids of critical violations. */
export async function criticalA11yViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter((v) => v.impact === 'critical').map((v) => v.id);
}

/** WCAG 2 A/AA scan: serious and critical violations, one line each with the offending nodes. */
export async function seriousWcagViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}
