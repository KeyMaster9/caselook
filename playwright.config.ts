import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const chromePath =
  process.env.CHROME_PATH ??
  (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);

export default defineConfig({
  testDir: './tests/browser',
  use: {
    baseURL: 'http://127.0.0.1:4180',
    browserName: 'chromium',
    launchOptions: { executablePath: chromePath, args: ['--no-sandbox'] },
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'npm run preview', port: 4180, reuseExistingServer: !process.env.CI },
    {
      command: 'npm run preview -- --base=/caselook/ --port=4181',
      port: 4181,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
