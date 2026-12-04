import { expect, test } from "@playwright/test";

// The scroll effects must look the same in every browser. Chrome, Edge and Safari run them in CSS;
// Firefox runs them from src/scripts/scroll-effects.ts. These tests run in all of them.
for (const url of ["/", "/en/"]) {
  test.describe(`scroll effects on ${url}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(url);
    });

    const geometry = (page: import("@playwright/test").Page) =>
      page.locator("#kelias").evaluate((el) => ({
        top: el.getBoundingClientRect().top + scrollY,
        range: el.getBoundingClientRect().height - innerHeight,
        position: getComputedStyle(el.querySelector(".pin-sticky") ?? el).position,
      }));
    /** How far the progress bar is filled, 0 to 1, read from what the browser actually draws. */
    const bar = (page: import("@playwright/test").Page) =>
      page.locator("#kelias .progress").evaluate((el) => {
        const fill = el.querySelector("span");
        return fill ? fill.getBoundingClientRect().width / el.getBoundingClientRect().width : -1;
      });

    test("the admission steps hold the page and slide sideways", async ({ page }) => {
      const g = await geometry(page);
      expect(g.position).toBe("sticky");
      expect(g.range).toBeGreaterThan(1500);
      const steps = page.locator("#kelias ol > li h3");

      await page.evaluate((y) => scrollTo(0, y), g.top + g.range * 0.02);
      await expect(steps.first()).toBeInViewport();
      await expect(steps.last()).not.toBeInViewport();
      await expect.poll(() => bar(page)).toBeLessThan(0.08);

      await page.evaluate((y) => scrollTo(0, y), g.top + g.range * 0.5);
      await expect.poll(() => bar(page)).toBeGreaterThan(0.44);
      await expect.poll(() => bar(page)).toBeLessThan(0.56);

      await page.evaluate((y) => scrollTo(0, y), g.top + g.range * 0.98);
      await expect(steps.last()).toBeInViewport();
      await expect.poll(() => bar(page)).toBeGreaterThan(0.92);
      await expect(page.locator("#kelias .pin-meta .btn")).toBeInViewport();
    });

    test("the statement fills with white as it is scrolled through", async ({ page }) => {
      const span = page.locator(".k1-fill span");
      const filled = () => span.evaluate((el) => parseFloat(getComputedStyle(el).backgroundSize));
      const place = (fraction: number) =>
        span.evaluate((el, f) => {
          const r = el.getBoundingClientRect();
          // f = how much of the way the text has travelled from entering at the bottom to leaving at the top
          scrollTo(0, r.top + scrollY - innerHeight + f * (innerHeight + r.height));
        }, fraction);
      await place(0.05);
      await expect.poll(filled).toBeLessThan(5);
      await place(0.35);
      await expect.poll(filled).toBeGreaterThan(35);
      await expect.poll(filled).toBeLessThan(65);
      await place(0.7);
      await expect.poll(filled).toBeGreaterThan(95);
    });

    test("with reduced motion nothing is pinned or dimmed", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      expect((await geometry(page)).position).toBe("static");
      const colour = await page.locator(".k1-fill span").evaluate((el) => getComputedStyle(el).color);
      expect(colour).not.toContain("0.2");
    });
  });
}
