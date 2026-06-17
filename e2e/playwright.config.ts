import { defineConfig } from '@playwright/test';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

export default defineConfig({
  testDir:        './tests',
  globalSetup:    './global-setup',
  globalTeardown: './global-teardown',
  workers:        1,
  retries:        1,
  timeout:        30_000,
  use: {
    baseURL:   'http://localhost:3000',
    trace:     'on-first-retry',
    video:     'on-first-retry',
    headless:  true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
});
