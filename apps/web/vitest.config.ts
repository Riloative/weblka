import { defineConfig } from "vitest/config";

// Unit tests live next to the code in src/. Playwright owns tests/e2e.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
