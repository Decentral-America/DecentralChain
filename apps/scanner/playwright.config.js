import { defineConfig, devices } from '@playwright/test';

// E2E_BASE_URL points the suite at an already running server (e.g. `react-router-serve`
// on a production build) instead of starting the dev server.
const externalBaseURL = process.env.E2E_BASE_URL;

// PR CI sets E2E_BROWSERS=chromium; the nightly workflow leaves it unset (all browsers).
const chromiumOnly = process.env.E2E_BROWSERS === 'chromium';
const chromiumProjects = ['chromium', 'Pixel 7'];

// Mobile projects also skip @mobile-known: tests that fail at phone sizes today.
const mobileGrepInvert = process.env.CI ? [/@quarantine/, /@mobile-known/] : [];

export default defineConfig({
  // Specs tagged @quarantine fail today and are skipped in CI. The list may only shrink.
  grepInvert: process.env.CI ? /@quarantine/ : undefined,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { grepInvert: mobileGrepInvert, name: 'iPhone 13', use: { ...devices['iPhone 13'] } },
    { grepInvert: mobileGrepInvert, name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
  ].filter((project) => !chromiumOnly || chromiumProjects.includes(project.name)),
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'playwright-report/results.xml' }],
  ],
  retries: process.env.CI ? 2 : 1,
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: externalBaseURL ?? 'http://localhost:5173',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'pnpm run dev --port 5173',
        port: 5173,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
