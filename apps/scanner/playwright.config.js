import { defineConfig, devices } from '@playwright/test';

// E2E_BASE_URL points the suite at an already running server (e.g. `react-router-serve`
// on a production build) instead of starting the dev server.
const externalBaseURL = process.env.E2E_BASE_URL;

// PR CI sets E2E_BROWSERS=chromium; the nightly workflow leaves it unset (all browsers).
const chromiumOnly = process.env.E2E_BROWSERS === 'chromium';
const chromiumProjects = ['chromium', 'Pixel 7'];

// ECO-121: mocked projects answer chain hosts from recorded fixtures and never retry.
// E2E_LIVE=1 selects the nightly live-testnet project instead.
const live = process.env.E2E_LIVE === '1';
const grepInvert = [/@live/, ...(process.env.CI ? [/@quarantine/] : [])];

export default defineConfig({
  // Specs tagged @quarantine fail today and are skipped in CI. The list may only shrink.
  projects: live
    ? [{ name: 'live-testnet', retries: 1, timeout: 90_000, use: { browserName: 'chromium' } }]
    : [
        { grepInvert, name: 'chromium', use: { browserName: 'chromium' } },
        { grepInvert, name: 'firefox', use: { browserName: 'firefox' } },
        { grepInvert, name: 'webkit', use: { browserName: 'webkit' } },
        { grepInvert, name: 'iPhone 13', use: { ...devices['iPhone 13'] } },
        { grepInvert, name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
      ].filter((project) => !chromiumOnly || chromiumProjects.includes(project.name)),
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'playwright-report/results.xml' }],
  ],
  retries: 0,
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: externalBaseURL ?? 'http://localhost:5173',
    headless: true,
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
    video: 'retain-on-failure',
  },
  webServer: externalBaseURL
    ? undefined
    : {
        // Production build: the dev server reloads pages when it optimizes dependencies mid-run.
        command: 'pnpm run build && pnpm run start',
        // The root loader defaults to mainnet; the suite runs against testnet URLs.
        env: {
          DCC_DATA_SERVICE_URL: 'https://testnet-data-service.decentralchain.io/v0',
          DCC_MATCHER_URL: 'https://testnet-matcher.decentralchain.io',
          DCC_NODE_URL: 'https://testnet-node.decentralchain.io',
          PORT: '5173',
        },
        port: 5173,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
