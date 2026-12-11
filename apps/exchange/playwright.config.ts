import { defineConfig, devices } from '@playwright/test';

// PR CI sets E2E_BROWSERS=chromium; the nightly workflow leaves it unset (all browsers).
const chromiumOnly = process.env.E2E_BROWSERS === 'chromium';
const chromiumProjects = ['chromium', 'Pixel 7'];

// Mobile projects also skip @mobile-known: tests that fail at phone sizes today.
// ECO-121: mocked projects answer chain hosts from recorded fixtures and never retry.
// E2E_LIVE=1 selects the nightly live-testnet project instead.
const live = process.env.E2E_LIVE === '1';
const grepInvert = [/@live/, ...(process.env.CI ? [/@quarantine/] : [])];
const mobileGrepInvert = [...grepInvert, ...(process.env.CI ? [/@mobile-known/] : [])];

/**
 * Exchange app — enterprise-grade Playwright configuration.
 *
 * Three-browser matrix (chromium, firefox, webkit) to catch cross-browser
 * regressions before they reach users.  Video and screenshots are retained
 * only on failure to keep CI artifacts small.
 */
export default defineConfig({
  /* Routes are lazy chunks, slow to arrive on a busy runner */
  expect: { timeout: 20_000 },
  /* Fail the build on CI if a test is accidentally left in .only mode */
  forbidOnly: !!process.env.CI,

  /* Run tests in parallel across files */
  fullyParallel: true,

  // Specs tagged @quarantine fail today and are skipped in CI. The list may only shrink.
  /* Browser project matrix */
  projects: live
    ? [
        {
          name: 'live-testnet',
          // E2E_ACCOUNT=1 runs only the signed-in @live flows, which need TEST_SEED (ECO-130).
          ...(process.env.E2E_ACCOUNT === '1' ? { grep: /@live/ } : { grepInvert: /@live/ }),
          retries: 1,
          timeout: 120_000,
          use: { ...devices['Desktop Chrome'] },
        },
      ]
    : [
        {
          grepInvert,
          name: 'chromium',
          use: { ...devices['Desktop Chrome'] },
        },
        {
          grepInvert,
          name: 'firefox',
          use: { ...devices['Desktop Firefox'] },
        },
        {
          grepInvert,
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

  /* A mocked run that needs a retry is a bug (live-testnet sets its own) */
  retries: 0,

  /* Directory containing all spec files */
  testDir: './e2e',

  /* Per-test timeout: signed-in tests walk the whole wallet wizard */
  timeout: 90_000,

  use: {
    /* All requests go to the preview server on the port fixed in vite.config.ts */
    baseURL: 'http://localhost:3333',

    headless: true,

    /* Screenshots only attached when a test fails */
    screenshot: 'only-on-failure',

    /* A service worker would answer requests behind the guard's back */
    serviceWorkers: 'block',

    /* Traces on first retry help diagnose flaky tests */
    trace: 'on-first-retry',

    /* Video retained only when a test fails */
    video: 'retain-on-failure',
  },

  // A production build (testnet config from .env.development): the dev server reloads pages when it
  // optimizes dependencies mid-run, which fails tests at random with no retries (ECO-121).
  webServer: {
    command: 'pnpm run e2e:serve',
    port: 3333,
    /* In CI always start fresh; locally reuse a running server */
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
