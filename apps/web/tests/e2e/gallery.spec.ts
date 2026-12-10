import { expect, test } from "@playwright/test";

// The first sample story carries a gallery of plain colour tiles (src/data/news.ts).
const STORY = "/naujienos/2026/pavyzdine-naujiena-1/";

test("gallery pictures open in a viewer on the page, with keyboard and buttons", async ({ page }) => {
  await page.goto(STORY);
  const links = page.locator("[data-gallery-item]");
  await expect(links).toHaveCount(4);
  const dialog = page.locator("dialog.lightbox");
  await expect(dialog).toBeHidden();

  await links.nth(1).click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${STORY}$`));
  const big = dialog.locator("img");
  await expect(big).toHaveAttribute("src", /pavyzdys-2\.webp$/);
  await expect(big).toHaveAttribute("alt", "Pavyzdinė nuotrauka 2");
  await expect(dialog.locator("[data-gallery-count]")).toHaveText("2 / 4");

  await dialog.locator("[data-gallery-next]").click();
  await expect(big).toHaveAttribute("src", /pavyzdys-3\.webp$/);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  // Past the last picture it starts again.
  await expect(dialog.locator("[data-gallery-count]")).toHaveText("1 / 4");
  await page.keyboard.press("ArrowLeft");
  await expect(big).toHaveAttribute("src", /pavyzdys-4\.webp$/);

  // The picture fits the screen whole.
  const box = await big.boundingBox();
  const view = page.viewportSize();
  expect(box && view && box.width <= view.width + 1 && box.height <= view.height + 1).toBe(true);

  await dialog.locator("[data-gallery-close]").click();
  await expect(dialog).toBeHidden();
  await expect(links.nth(3)).toBeFocused();

  await links.first().click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("without the script a gallery picture is a plain link to its file", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(STORY);
  await expect(page.locator("[data-gallery-item]").first()).toHaveAttribute(
    "href",
    "/sample/pavyzdys-1.webp",
  );
  await expect(page.locator("dialog.lightbox")).toBeHidden();
  await context.close();
});
