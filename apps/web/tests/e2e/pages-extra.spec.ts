import { expect, test } from "@playwright/test";

test("search finds a page and announces the count", async ({ page }) => {
  await page.goto("/paieska/?q=stojantiesiems");
  await expect(page.locator("[data-results]")).toBeVisible();
  await expect(page.locator("[data-status]")).not.toBeEmpty();
  await expect(page.locator("[data-list] a").first()).toHaveAttribute("href", /^\//);
});

test("search says so when nothing is found", async ({ page }) => {
  await page.goto("/paieska/");
  await page.getByRole("searchbox").fill("qqzzxxyy");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.locator("[data-status]")).toHaveText("Nieko nerasta.");
});

test("news feeds are valid RSS in both languages", async ({ request }) => {
  for (const url of ["/naujienos/rss.xml", "/en/news/rss.xml"]) {
    const res = await request.get(url);
    expect(res.ok()).toBe(true);
    const xml = await res.text();
    expect(xml).toContain('<rss version="2.0">');
    expect(xml).toContain("<item>");
  }
});

test("site index lists every institutional section", async ({ page }) => {
  await page.goto("/informacijos-rodykle/");
  expect(await page.locator(".index-list a").count()).toBeGreaterThanOrEqual(30);
});
