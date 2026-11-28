import { defineConfig, devices } from "@playwright/test";

/**
 * Mobile first test suite. Runs every page on real phone sizes with touch emulation.
 *
 *   pnpm test:mobile                      # against the dev server on :3000 (started if needed)
 *   PW_BASE_URL=http://localhost:3100 pnpm test:mobile   # against `next start`
 *   pnpm test:mobile:report               # open the HTML report
 */
const baseURL = process.env.PW_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/mobile",
  globalSetup: "./tests/mobile/global-setup.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: process.env.PW_BASE_URL
    ? undefined
    : { command: "corepack pnpm dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "iphone-se", testIgnore: /flows\.spec/, use: { ...devices["iPhone SE"] } },
    { name: "iphone-15", use: { ...devices["iPhone 15"] } },
    { name: "pixel-7", use: { ...devices["Pixel 7"] } },
    {
      name: "fold-folded",
      testIgnore: /flows\.spec/,
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 344, height: 882 },
        screen: { width: 344, height: 882 },
      },
    },
    { name: "iphone-15-landscape", testIgnore: /flows\.spec/, use: { ...devices["iPhone 15 landscape"] } },
  ],
});
