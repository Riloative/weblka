import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the built static site (`pnpm build` first), exactly as it will be served.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://127.0.0.1:4399", trace: "off" },
  webServer: {
    // A dedicated port and no server reuse, so tests can never run against a stray dev server.
    command: "pnpm exec astro preview --host 127.0.0.1 --port 4399 --ignore-lock",
    url: "http://127.0.0.1:4399",
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
    // The site must behave the same in every major browser (Edge is Chromium, like the two above).
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } },
    { name: "safari", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
});
