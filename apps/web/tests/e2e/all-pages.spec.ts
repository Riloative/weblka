import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROUTES } from "../../src/lib/routes";

// Every page in the built site gets the same baseline checks, so a new page cannot ship without them.
const DIST = join(import.meta.dirname, "../../dist");

function listPages(dir: string, base = ""): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listPages(full, `${base}/${name}`);
    return name === "index.html" ? [`${base}/`] : [];
  });
}
const pages = listPages(DIST).sort();

/**
 * Pages in the route table that are not built yet. Links to them are expected to be dead for now.
 * Remove a route from this list when its page is built; the test fails if a listed page already exists.
 */
const NOT_BUILT_YET = [
  "parents",
  "stories",
  "studies",
  "soldiers",
  "community",
  "research",
  "about",
  "press",
  "events",
  "contacts",
  "search",
  "easyRead",
  "signLanguage",
  "siteIndex",
  "accessibility",
  "cookies",
  "newsFeed",
] as const;
const expectedDead = new Set<string>(
  NOT_BUILT_YET.flatMap((id) => {
    const r = ROUTES[id];
    return [r.lt, ...(r.en ? [`/en${r.en}`] : [])];
  }),
);
// Posted to by forms; built in the forms API phase.
const FUTURE_ENDPOINTS = ["/api/forms/newsletter/", "/api/forms/registration/"];

test("the site has the expected number of pages", () => {
  expect(pages.length).toBeGreaterThanOrEqual(29);
});

for (const url of pages) {
  test.describe(`page ${url}`, () => {
    test("baseline: language, one h1, title, canonical, landmarks", async ({ page }) => {
      await page.goto(url);
      await expect(page.locator("html")).toHaveAttribute("lang", url.startsWith("/en/") ? "en" : "lt");
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/.+ – .+|Generolo|General/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${url}$`));
      await expect(page.locator("header.hdr")).toHaveCount(1);
      await expect(page.locator("main#turinys")).toHaveCount(1);
      await expect(page.locator("footer.ftr")).toHaveCount(1);
    });

    test("no accessibility violations (WCAG 2.2 AA)", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(url);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
      ).toEqual([]);
    });

    test("no horizontal scrolling at 320px and 1440px", async ({ page }) => {
      for (const width of [320, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(url);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${url} at ${width}px`).toBe(0);
      }
    });
  });
}

test("internal links: none are broken, apart from pages known not to be built yet", () => {
  const broken = new Set<string>();
  const seenDead = new Set<string>();
  for (const url of pages) {
    const html = readFileSync(join(DIST, url, "index.html"), "utf8");
    for (const m of html.matchAll(/(?:href|action)="(\/[^"#?]*)/g)) {
      const target = m[1] ?? "";
      if (target.startsWith("//")) continue;
      const file = target.endsWith("/") ? join(DIST, target, "index.html") : join(DIST, target);
      if (existsSync(file)) continue;
      if (expectedDead.has(target)) seenDead.add(target);
      else if (!FUTURE_ENDPOINTS.includes(target)) broken.add(`${url} → ${target}`);
    }
  }
  expect([...broken].sort()).toEqual([]);
  // Keep the allowlist honest: a page that now exists must be removed from NOT_BUILT_YET.
  for (const dead of expectedDead) {
    const file = dead.endsWith("/") ? join(DIST, dead, "index.html") : join(DIST, dead);
    expect(existsSync(file), `${dead} is built: remove it from NOT_BUILT_YET`).toBe(false);
  }
});
