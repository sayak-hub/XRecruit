import { defineConfig } from '@playwright/test';

const PORT = 4100;
// Optional overrides, useful on machines where Playwright's own browser can't be downloaded.
const exe = process.env.PW_CHROMIUM_PATH;
const args = process.env.PW_CHROMIUM_ARGS ? process.env.PW_CHROMIUM_ARGS.split('\n') : [];

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    screenshot: 'only-on-failure',
    launchOptions: exe ? { executablePath: exe, args } : {},
  },
  webServer: {
    command: `npm run build && rm -f server/test.db* && cd server && DB_FILE=test.db PORT=${PORT} npx tsx src/index.ts`,
    url: `http://localhost:${PORT}/api/meta`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
