import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { locale: "lt", url: "/", other: "/en/", title: /Generolo Jono Žemaičio Lietuvos karo akademija/ },
  { locale: "en", url: "/en/", other: "/", title: /General Jonas Žemaitis Military Academy of Lithuania/ },
] as const;

for (const p of pages) {
  test.describe(`home page (${p.locale})`, () => {
    test("has correct language, title, one h1 and hreflang links", async ({ page }) => {
      await page.goto(p.url);
      await expect(page.locator("html")).toHaveAttribute("lang", p.locale);
      await expect(page).toHaveTitle(p.title);
      await expect(page.locator("h1")).toHaveCount(1);
      for (const l of ["lt", "en", "x-default"]) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${l}"]`)).toHaveCount(1);
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${p.url}$`));
    });

    test("has no accessibility violations (WCAG 2.2 AA)", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(p.url);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });

    test("menu opens, is accessible, and closes with Escape", async ({ page }) => {
      await page.goto(p.url);
      const button = page.locator("[data-nav-toggle]");
      const menu = page.locator("#meniu");
      await expect(menu).toBeHidden();
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(menu).toBeVisible();
      await expect(menu.locator(".menu-main a")).toHaveCount(6);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => v.id)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(button).toBeFocused();
    });

    test("language switch goes to the equivalent page", async ({ page }) => {
      await page.goto(p.url);
      await page.locator("[data-nav-toggle]").click();
      const other = p.locale === "lt" ? "en" : "lt";
      await page.locator(`#meniu a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${p.other}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", other);
    });

    test("skip link is the first focusable element and is visible on focus", async ({ page }) => {
      await page.goto(p.url);
      await page.keyboard.press("Tab");
      const skip = page.locator(".skip-link");
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
    });

    test("loads nothing from third parties", async ({ page }) => {
      const foreign: string[] = [];
      page.on("request", (r) => {
        const host = new URL(r.url()).hostname;
        if (host !== "127.0.0.1") foreign.push(r.url());
      });
      await page.goto(p.url);
      await page.waitForLoadState("networkidle");
      expect(foreign).toEqual([]);
    });
  });
}

test("no horizontal scrolling from 320px to 1920px", async ({ page }) => {
  for (const url of ["/", "/en/"]) {
    for (const width of [320, 360, 390, 768, 820, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${url} at ${width}px`).toBe(0);
    }
  }
});

test("without JavaScript the full menu is still reachable", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#meniu .menu-main a").first()).toBeVisible();
  await context.close();
});

test("404 page is served for unknown URLs and is not indexed", async ({ page }) => {
  const response = await page.goto("/tokio-puslapio-nera/");
  expect(response?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator("h1")).toHaveCount(1);
});
