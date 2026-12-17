import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests for user accounts. Runs the dev server, where `PUBLIC_AUTH_ENABLED` is true,
 * against the local mock IdP from `scripts/mock-idp.js` and the local API from packages/markwiemer-api.
 */
export default defineConfig({
  testDir: "../src/e2e/auth",
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: "html",
  timeout: 30_000,
  use: {
    locale: "en-US",
    trace: "on-first-retry",
    baseURL: "http://localhost:8912",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run mock-idp",
      url: "http://localhost:8911/.well-known/openid-configuration",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npm run api:dev",
      // The API dev server listens on 127.0.0.1 only, see packages/markwiemer-api `dev`
      url: "http://127.0.0.1:8787/health",
      // Applies D1 migrations, then cold-starts workerd, which is slow on busy CI runners
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npm run dev -- --port 8912",
      url: "http://localhost:8912",
      reuseExistingServer: !process.env.CI,
    },
  ],
});
