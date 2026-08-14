import { defineConfig } from "@playwright/test";

/**
 * The shared test account means the suite always runs single-worker; the QA
 * platform serializes dry runs on the `account:default` lease for the same reason.
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/results.json" }],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    baseURL: process.env.APP_BASE_URL ?? "http://localhost:5199",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Dedicated port, and never reuse whatever happens to be listening: a stray
  // dev server on the same port would silently become the system under test.
  webServer: {
    command: "node app/server.mjs",
    url: "http://localhost:5199/health",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
