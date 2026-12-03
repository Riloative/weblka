import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const url of ["/", "/en/"]) {
  test.describe(`home sections (${url})`, () => {
    test("heading outline: one h1, then section h2s in order", async ({ page }) => {
      await page.goto(url);
      const levels = await page
        .locator("main :is(h1, h2, h3)")
        .evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
      expect(levels[0]).toBe(1);
      expect(levels.filter((l) => l === 1)).toHaveLength(1);
      // never skip a level going down (h1 → h3 without an h2)
      levels.forEach((level, i) => {
        if (i > 0) expect(level - (levels[i - 1] ?? level)).toBeLessThanOrEqual(1);
      });
      await expect(page.locator("main h2")).toHaveCount(6);
    });

    test("audience rail has six links and can be reached by keyboard", async ({ page }) => {
      await page.goto(url);
      const posters = page.locator(".k1-posters .poster");
      await expect(posters).toHaveCount(6);
      await posters.last().focus();
      await expect(posters.last()).toBeInViewport();
    });

    test("admission steps are a plain four-item list when motion is reduced", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(url);
      const section = page.locator("#kelias");
      await expect(section.locator("ol > li")).toHaveCount(4);
      const pinned = await section.locator(".pin-sticky").evaluate((el) => getComputedStyle(el).position);
      expect(pinned).toBe("static");
      for (const item of await section.locator("ol > li h3").all()) {
        await item.scrollIntoViewIfNeeded();
        await expect(item).toBeInViewport();
      }
    });

    test("admission steps pin and slide when motion is allowed", async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "scroll-driven animations are checked in Chromium");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(url);
      const section = page.locator("#kelias");
      const info = await section.evaluate((el) => ({
        top: el.getBoundingClientRect().top + scrollY,
        height: el.getBoundingClientRect().height,
        vh: innerHeight,
        position: getComputedStyle(el.querySelector(".pin-sticky") ?? el).position,
      }));
      expect(info.position).toBe("sticky");
      expect(info.height).toBeGreaterThan(info.vh * 3);
      const range = info.height - info.vh;
      const first = section.locator("ol > li").first();
      const last = section.locator("ol > li").last();
      await page.evaluate((y) => scrollTo(0, y), info.top + range * 0.02);
      await expect(first.locator("h3")).toBeInViewport();
      await page.evaluate((y) => scrollTo(0, y), info.top + range * 0.98);
      await expect(last.locator("h3")).toBeInViewport();
      // the call to action stays on screen for the whole pinned stretch
      await expect(section.locator(".pin-meta .btn")).toBeInViewport();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => v.id)).toEqual([]);
    });

    test("newsletter form has labelled fields and three audience groups", async ({ page }) => {
      await page.goto(url);
      const form = page.locator(".nl-form");
      await expect(form.getByRole("group")).toHaveCount(1);
      await expect(form.getByRole("checkbox")).toHaveCount(3);
      await expect(form.getByRole("textbox")).toHaveAttribute("type", "email");
      await expect(form.getByRole("textbox")).toHaveAccessibleName(/.+/);
    });

    test("interactive targets are at least 24×24 CSS pixels (WCAG 2.2 target size)", async ({ page }) => {
      await page.goto(url);
      const small = await page.locator("main a, main button, header a, header button").evaluateAll((els) =>
        els
          .filter((e) => {
            const r = e.getBoundingClientRect();
            const inline = getComputedStyle(e).display === "inline";
            return r.width > 0 && !inline && (r.width < 24 || r.height < 24);
          })
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      expect(small).toEqual([]);
    });
  });
}
