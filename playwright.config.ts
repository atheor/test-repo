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
    // Swag Labs is the system under test: it is what the QA platform crawls
    // (`crawl_base_url`), so the app_map / app_flow / api_endpoint corpus that
    // grounds generated specs describes this app and no other. Generated specs
    // inherit this baseURL and so run against the app they were written for.
    baseURL: process.env.APP_BASE_URL ?? "https://www.saucedemo.com",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // The local demo app is no longer the system under test, but it still backs
  // the reference password-reset spec, which pins its own baseURL to this port.
  // Dedicated port, and never reuse whatever happens to be listening: a stray
  // dev server on the same port would silently become the system under test.
  webServer: {
    command: "node app/server.mjs",
    url: "http://localhost:5199/health",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
