import { defineConfig, devices } from '@playwright/test';

// The evaluator starts the UI and API itself, so there is no webServer block here.
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173';
const jsonFile = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'e2e-results/results.json';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1, // all tests share one database, so run them one at a time
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['json', { outputFile: jsonFile }]],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});