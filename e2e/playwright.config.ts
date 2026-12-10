import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  projects: [
    {
      name: 'exchange-chromium',
      testDir: './exchange',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.EXCHANGE_URL ?? 'http://localhost:3333',
      },
    },
  ],
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  retries: 0,
  timeout: 30_000,
  use: {
    headless: true,
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
  webServer: {
    // Production build, as in apps/exchange/playwright.config.ts.
    command: 'pnpm --filter exchange e2e:serve',
    port: 3333,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
