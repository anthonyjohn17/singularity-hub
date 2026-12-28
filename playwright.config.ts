import { defineConfig } from '@playwright/test';

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3547';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: 'list',
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL,
    browserName: 'chromium',
    actionTimeout: 8_000,
    launchOptions: { executablePath },
    viewport: { width: 1440, height: 900 },
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  // Without BASE_URL, run a local production build prepared with npm run build.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3547',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 45_000,
      },
});
