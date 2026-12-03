import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Visitor statistics (docs/analytics.md). These tests need a site built with statistics switched on:
//   ANALYTICS_WEBSITE_ID=00000000-0000-4000-8000-000000000001 pnpm build
// CI does that in a separate step; with an ordinary build they check that nothing is sent.
const DIST = join(import.meta.dirname, "../../dist");
const html = existsSync(join(DIST, "index.html")) ? readFileSync(join(DIST, "index.html"), "utf8") : "";
const siteId = /data-stats-site="([^"]+)"/.exec(html)?.[1] ?? null;

async function capture(page: Page): Promise<string[]> {
  const sent: string[] = [];
  await page.route("**/api/stats", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  return sent;
}

test("without the setting, pages send nothing", async ({ page }) => {
  test.skip(siteId !== null, "this build has statistics switched on");
  const sent = await capture(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(sent).toEqual([]);
});

test.describe("with statistics switched on", () => {
  test.skip(siteId === null, "this build has statistics switched off");

  test("one message per page view, without the query string or the referring page", async ({ page }) => {
    const sent = await capture(page);
    await page.goto("/paieska/?q=slaptas-zodis", { referer: "https://www.example.org/some/page?id=5" });
    await expect.poll(() => sent.length).toBe(1);
    const message = JSON.parse(sent[0] ?? "{}") as { type: string; payload: Record<string, string> };
    expect(message.type).toBe("event");
    expect(Object.keys(message.payload).sort()).toEqual(
      ["hostname", "language", "referrer", "screen", "title", "url", "website"].sort(),
    );
    expect(message.payload["website"]).toBe(siteId);
    expect(message.payload["url"]).toBe("/paieska/");
    expect(message.payload["referrer"]).toBe("https://www.example.org/");
    expect(sent[0]).not.toContain("slaptas");
    expect(sent[0]).not.toContain("some/page");
  });

  test("nothing is stored in the browser", async ({ page, context }) => {
    const sent = await capture(page);
    await page.goto("/stojantiesiems/");
    await expect.poll(() => sent.length).toBe(1);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });

  for (const signal of ["doNotTrack", "globalPrivacyControl"] as const) {
    test(`nothing is sent when the browser says ${signal}`, async ({ page }) => {
      await page.addInitScript((name) => {
        Object.defineProperty(Navigator.prototype, name, { get: () => (name === "doNotTrack" ? "1" : true) });
      }, signal);
      const sent = await capture(page);
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      expect(sent).toEqual([]);
    });
  }

  test("the cookies page says that statistics are collected", async ({ page }) => {
    await page.goto("/slapukai/");
    await expect(page.locator("main")).toContainText("Do Not Track");
  });
});
