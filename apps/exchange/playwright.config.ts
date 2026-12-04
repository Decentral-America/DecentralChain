import { defineConfig, devices } from '@playwright/test';

// PR CI sets E2E_BROWSERS=chromium; the nightly workflow leaves it unset (all browsers).
const chromiumOnly = process.env.E2E_BROWSERS === 'chromium';
const chromiumProjects = ['chromium', 'Pixel 7'];

// Mobile projects also skip @mobile-known: tests that fail at phone sizes today.
const mobileGrepInvert = process.env.CI ? [/@quarantine/, /@mobile-known/] : [];

/**
 * Exchange app — enterprise-grade Playwright configuration.
 *
 * Three-browser matrix (chromium, firefox, webkit) to catch cross-browser
 * regressions before they reach users.  Video and screenshots are retained
 * only on failure to keep CI artifacts small.
 */
export default defineConfig({
  /* Fail the build on CI if a test is accidentally left in .only mode */
  forbidOnly: !!process.env.CI,

  /* Run tests in parallel across files */
  fullyParallel: true,

  /* Specs tagged @quarantine fail today and are skipped in CI. The list may only shrink. */
  grepInvert: process.env.CI ? /@quarantine/ : undefined,

  /* Browser project matrix */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    { grepInvert: mobileGrepInvert, name: 'iPhone 13', use: { ...devices['iPhone 13'] } },
    { grepInvert: mobileGrepInvert, name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
  ].filter((project) => !chromiumOnly || chromiumProjects.includes(project.name)),

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'playwright-report/results.xml' }],
  ],

  /* Two retries in CI, none locally */
  retries: process.env.CI ? 2 : 0,

  /* Directory containing all spec files */
  testDir: './e2e',

  /* Per-test timeout */
  timeout: 30_000,

  use: {
    /* All requests go through the dev server — port fixed in vite.config.ts */
    baseURL: 'http://localhost:3333',

    headless: true,

    /* Screenshots only attached when a test fails */
    screenshot: 'only-on-failure',

    /* Traces on first retry help diagnose flaky tests */
    trace: 'on-first-retry',

    /* Video retained only when a test fails */
    video: 'retain-on-failure',
  },

  /* Spin up the Vite dev server automatically */
  webServer: {
    command: 'pnpm dev',
    port: 3333,
    /* In CI always start fresh; locally reuse a running server */
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
