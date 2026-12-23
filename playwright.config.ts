import { defineConfig, devices } from '@playwright/test';

// Film playback needs H.264, which only branded Chrome includes. These projects run in CI only:
// on macOS, Chrome leaves its updater holding the output pipes and Playwright never exits.
const playback = '**/film-playback.spec.ts';
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } };
const mobile = devices['Pixel 7'];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10000,
  },
  projects: [
    { name: 'desktop-chromium', testIgnore: playback, use: desktop },
    { name: 'mobile-chromium', testIgnore: playback, use: mobile },
    ...(process.env.CI ? [
      { name: 'desktop-chrome', testMatch: playback, use: { ...desktop, channel: 'chrome' } },
      { name: 'mobile-chrome', testMatch: playback, use: { ...mobile, channel: 'chrome' } },
    ] : []),
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
