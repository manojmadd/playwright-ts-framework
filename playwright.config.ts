import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';
import { STORAGE_STATE } from './src/config/paths';

/**
 * One config, five projects:
 *  - setup                      → logs in once, saves storageState (src/fixtures/auth.setup.ts)
 *  - chromium / firefox / webkit → UI + E2E specs (tests/ui, tests/e2e), start authenticated
 *  - api                        → API specs (tests/api), no browser
 *
 * Evidence policy: trace on first retry, screenshot + video only on failure.
 * Retries only in CI so local runs surface flakiness instead of hiding it.
 */
const uiProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testDir: './tests',
  testIgnore: /tests\/(api|hybrid)\//,
  dependencies: ['setup'],
  use: { ...device, storageState: STORAGE_STATE },
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.CI,
  retries: env.CI ? 2 : 0,
  // shared public demo server: keep local parallelism modest
  workers: env.CI ? 4 : 3,
  // the public demo backend can take 30s+ on login under load; see README "Known environment behaviour"
  timeout: 90_000,
  expect: { timeout: 10_000 },
  outputDir: 'test-results',

  // CI: blob per shard/job, merged into one HTML + JUnit report by the pipeline (see .github/workflows/ci.yml).
  // Local: list + HTML + JUnit. Both: run history into SQLite (npm run history).
  reporter: env.CI
    ? [['blob'], ['github'], ['./src/reporters/SqliteReporter.ts']]
    : [
        ['list'],
        ['html', { open: 'never', outputFolder: 'playwright-report' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
        ['./src/reporters/SqliteReporter.ts'],
      ],

  use: {
    baseURL: env.BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 60_000, // shared demo server; a CI shard once lost its whole run to a 30 s first navigation
    testIdAttribute: 'data-testid',
    locale: 'en-US',
    timezoneId: 'Asia/Kolkata',
  },

  projects: [
    {
      name: 'setup',
      testDir: './src/fixtures',
      testMatch: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    uiProject('chromium', devices['Desktop Chrome']),
    uiProject('firefox', devices['Desktop Firefox']),
    uiProject('webkit', devices['Desktop Safari']),
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: env.API_URL, extraHTTPHeaders: { Accept: 'application/json' } },
    },
    {
      // API + SQLite reconciliation, no browser
      name: 'hybrid',
      testDir: './tests/hybrid',
      use: { baseURL: env.API_URL, extraHTTPHeaders: { Accept: 'application/json' } },
    },
  ],
});
