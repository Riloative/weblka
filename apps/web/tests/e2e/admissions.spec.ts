import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { locale: "lt", url: "/stojantiesiems/", twin: "/en/admissions/", h1: "Stojantiesiems" },
  { locale: "en", url: "/en/admissions/", twin: "/stojantiesiems/", h1: "Admissions" },
] as const;

for (const p of pages) {
  test.describe(`admissions page (${p.locale})`, () => {
    test("has one h1, the right language and points to its twin page", async ({ page }) => {
      await page.goto(p.url);
      await expect(page.locator("html")).toHaveAttribute("lang", p.locale);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(p.h1);
      const other = p.locale === "lt" ? "en" : "lt";
      await expect(page.locator(`link[rel="alternate"][hreflang="${other}"]`)).toHaveAttribute(
        "href",
        new RegExp(`${p.twin}$`),
      );
    });

    test("language switch lands on the twin page, not the home page", async ({ page }) => {
      await page.goto(p.url);
      await page.locator("[data-nav-toggle]").click();
      const other = p.locale === "lt" ? "en" : "lt";
      await page.locator(`#meniu .menu-side a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${p.twin}$`));
    });

    test("has no accessibility violations, with accordions closed and open", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(p.url);
      const scan = async () =>
        (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
            .analyze()
        ).violations.map((v) => `${v.id}: ${v.nodes.length}`);
      expect(await scan()).toEqual([]);
      for (const summary of await page.locator("details > summary").all()) await summary.click();
      expect(await scan()).toEqual([]);
    });

    test("accordion opens with the keyboard", async ({ page }) => {
      await page.goto(p.url);
      const first = page.locator("#duk details").first();
      await first.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(first).toHaveAttribute("open", "");
      await expect(first.locator(".acc-body")).toBeVisible();
    });

    test("registration form: every field is labelled, required ones are marked, hints are linked", async ({
      page,
    }) => {
      await page.goto(p.url);
      const form = page.locator("#registracija form");
      const inputs = form.locator('input:not([type="hidden"])');
      await expect(inputs).toHaveCount(6);
      for (const input of await inputs.all()) await expect(input).toHaveAccessibleName(/.+/);
      await expect(form.locator("input[required]")).toHaveCount(4);
      await expect(form.locator("#f-email")).toHaveAttribute("autocomplete", "email");
      await expect(form.locator("#f-town")).toHaveAccessibleDescription(/.+/);
      // the browser blocks an empty submission
      await form.getByRole("button").click();
      await expect(page).toHaveURL(new RegExp(`${p.url}$`));
    });

    test("breadcrumb structured data is valid JSON-LD", async ({ page }) => {
      await page.goto(p.url);
      const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
      const data = JSON.parse(raw ?? "{}") as {
        "@type": string;
        itemListElement: { position: number; name: string }[];
      };
      expect(data["@type"]).toBe("BreadcrumbList");
      expect(data.itemListElement.map((i) => i.position)).toEqual([1, 2]);
      expect(data.itemListElement[1]?.name).toBe(p.h1);
    });

    test("no horizontal scrolling from 320px to 1920px", async ({ page }) => {
      for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(p.url);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${p.url} at ${width}px`).toBe(0);
      }
    });
  });
}
