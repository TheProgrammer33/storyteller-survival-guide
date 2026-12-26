// Playwright: screen tests against the production preview build in installed Chrome.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5191/',
    channel: 'chrome',
    viewport: { width: 1366, height: 650 },
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:5191/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
