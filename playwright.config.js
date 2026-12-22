import { defineConfig, devices } from '@playwright/test';
// CI runs WebKit at iPad landscape (closest to her iPad). Locally, PW_PROJECT=chromium works too.
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  webServer: { command: 'node tools/serve.mjs 4173', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'ipad-webkit', use: { ...devices['iPad Pro 11 landscape'] } },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1194, height: 834 },
        hasTouch: true,
        // Cloud dev boxes ship one pre-installed Chromium; point at it when set.
        launchOptions: {
          // A fake mic lets the mic checks run without hardware.
          args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
          ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
        },
        permissions: ['microphone'],
      },
    },
  ],
});
