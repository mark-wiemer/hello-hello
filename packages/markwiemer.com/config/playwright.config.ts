import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { findFreePort, resolveE2ePort } from "./e2e-port";

// Playwright loads this config in the runner and again in each worker.
// Saving the port in the environment makes workers reuse the runner's port,
// because workers inherit the runner's environment.
const portWasConfigured = !!process.env.E2E_PORT;
const port = await resolveE2ePort(process.env, findFreePort);
process.env.E2E_PORT = String(port);
const baseURL = `http://localhost:${port}`;
// Playwright sets TEST_WORKER_INDEX only in workers, so this logs once per run
const isRunner = process.env.TEST_WORKER_INDEX === undefined;
if (isRunner) {
  console.debug(
    portWasConfigured
      ? `[e2e] Using configured port ${port}`
      : `[e2e] Serving preview on free port ${port}`,
  );
}

function defineProjects(ci: boolean) {
  const projects: PlaywrightTestConfig["projects"] = [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      grepInvert: /@headed/,
    },
  ];

  if (!ci) {
    projects.push({
      name: "chromium-headed",
      use: { ...devices["Desktop Chrome"], headless: false },
      grep: /@headed/,
    });
  }
  return projects;
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "../src/e2e",
  // Needs the dev server and mock IdP, see `playwright.auth.config.ts`
  testIgnore: "auth/**",
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  timeout: 10000,
  use: {
    locale: "en-US", // to test date formatting
    trace: "on-first-retry",
    baseURL,
  },
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: baseURL,
    // Reuse a server only on a port the user picked with E2E_PORT, e.g. a dev server
    reuseExistingServer: portWasConfigured,
  },
  projects: defineProjects(!!process.env.CI),
});
