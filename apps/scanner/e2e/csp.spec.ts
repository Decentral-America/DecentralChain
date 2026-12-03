/**
 * ECO-124 — the app's nonce-based CSP must let the page run with zero violations.
 *
 * Violations are collected two ways: the console (Chromium logs them there) and the
 * `securitypolicyviolation` DOM event (reported identically by Firefox and WebKit).
 */
import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/address', '/network', '/networkmap', '/dexpairs', '/asset'];

declare global {
  interface Window {
    __cspViolations?: string[];
  }
}

test.describe('Content-Security-Policy', () => {
  // The default headless UA counts as a bot (isbot), which renders without streaming.
  // A real browser UA exercises the streamed path and its inline scripts.
  test.use({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  });

  test('response carries exactly one nonce-based policy without unsafe-inline scripts', async ({
    request,
  }) => {
    const response = await request.get('/');
    const csp = response.headers()['content-security-policy'] ?? '';
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    expect(scriptSrc).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(csp).toContain('https://*.tile.openstreetmap.org');
  });

  for (const route of ROUTES) {
    test(`${route} loads and hydrates with zero CSP violations`, {
      annotation: { description: 'ECO-20', type: 'issue' },
      tag: '@mobile-known',
    }, async ({ page }) => {
      const consoleViolations: string[] = [];
      page.on('console', (message) => {
        if (/content security policy|refused to (load|execute|connect)/i.test(message.text())) {
          consoleViolations.push(message.text());
        }
      });
      await page.addInitScript(() => {
        window.__cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
          window.__cspViolations?.push(`${event.violatedDirective} ${event.blockedURI}`);
        });
      });

      await page.goto(route);
      await page.waitForLoadState('networkidle');
      if (route === '/networkmap') {
        // Leaflet is lazy-loaded; make sure OSM tiles were actually requested under the policy.
        await expect(page.locator('.leaflet-tile').first()).toBeAttached({ timeout: 15_000 });
        await page.waitForLoadState('networkidle');
      }

      const domViolations = await page.evaluate(() => window.__cspViolations ?? []);
      expect(consoleViolations, 'console CSP violations').toEqual([]);
      expect(domViolations, 'securitypolicyviolation events').toEqual([]);
      // window.__DCC_CONFIG__ comes from the nonced inline script
      const config = await page.evaluate(() => window.__DCC_CONFIG__);
      expect(config?.nodeUrl).toBeTruthy();
    });
  }
});
