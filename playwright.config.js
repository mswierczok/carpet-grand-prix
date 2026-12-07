import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173/carpet-grand-prix/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
      // CI has no physical GPU; explicitly enable Chromium's software WebGL renderer.
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' } },
    ...(process.env.CGP_TEST_WEBKIT === '1' ? [
      { name: 'mobile-webkit', use: { ...devices['iPhone 13'], launchOptions: {} } },
    ] : []),
  ],
  webServer: {
    command: 'npm run serve:test',
    url: 'http://127.0.0.1:4173/carpet-grand-prix/',
    reuseExistingServer: !process.env.CI,
  },
});
