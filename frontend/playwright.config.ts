/**
 * Playwright End-to-End Test Configuration for CampusBoard.
 *
 * Targets the e2e/ directory against either a running deployment
 * (PLAYWRIGHT_BASE_URL) or a locally launched Next.js server on port 3000.
 */

import { defineConfig, devices } from "@playwright/test";

// Base URL used across Playwright E2E test suites
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";

// Playwright configuration for desktop Chromium end-to-end verification
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
