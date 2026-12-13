import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: 'node src/server.js',
    url: 'http://127.0.0.1:4173/healthz',
    env: { PORT: '4173', GEMINI_API_KEY: '', EVENTS_FILE: 'test-results/events.jsonl' },
    reuseExistingServer: !process.env.CI,
  },
});
