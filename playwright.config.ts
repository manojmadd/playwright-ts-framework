import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

/**
 * One config, five projects:
 *  - chromium / firefox / webkit → UI + E2E specs (tests/ui, tests/e2e)
 *  - api                        → API specs (tests/api), no browser
 *  - (M2 adds a `setup` project that logs in once and saves storageState)
 *
 * Evidence policy: trace on first retry, screenshot + video only on failure.
 * Retries only in CI so local runs surface flakiness instead of hiding it.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.CI,
  retries: env.CI ? 2 : 0,
  workers: env.CI ? 4 : undefined,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  outputDir: 'test-results',

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL: env.BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    testIdAttribute: 'data-testid',
    locale: 'en-US',
    timezoneId: 'Asia/Kolkata',
  },

  projects: [
    {
      name: 'chromium',
      testDir: './tests',
      testIgnore: /tests\/api\//,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testDir: './tests',
      testIgnore: /tests\/api\//,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testDir: './tests',
      testIgnore: /tests\/api\//,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: env.API_URL },
    },
  ],
});
