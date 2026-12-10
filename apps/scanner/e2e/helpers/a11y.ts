import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function violations(page: Page, impacts: string[], tags?: string[]) {
  const builder = new AxeBuilder({ page });
  const results = await (tags ? builder.withTags(tags) : builder).analyze();
  return results.violations.filter((v) => impacts.includes(v.impact ?? ''));
}

/** Runs an axe scan of the current page and returns the ids of critical violations. */
export async function criticalA11yViolations(page: Page): Promise<string[]> {
  return (await violations(page, ['critical'])).map((v) => v.id);
}

/** WCAG 2.2 AA scan; one line per serious or critical violation, naming the first elements. */
export async function seriousA11yViolations(page: Page): Promise<string[]> {
  return (await violations(page, ['serious', 'critical'], WCAG_22_AA)).map(
    (v) =>
      `${v.id} x${v.nodes.length}: ${v.nodes
        .slice(0, 3)
        .map((node) => node.html.slice(0, 160))
        .join(' | ')}`,
  );
}
