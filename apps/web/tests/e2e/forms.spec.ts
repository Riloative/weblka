import { createHash } from "node:crypto";
import { expect, test, type Page, type Route } from "@playwright/test";

// The static site has no forms API, so these tests answer its requests themselves. The API has its own tests
// (apps/forms); here we check what the visitor sees, and that the browser solves a real proof-of-work challenge.
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const SALT = "testsalt?expires=9999999999&";
const NUMBER = 137;

async function mockApi(
  page: Page,
  answer: (body: Record<string, unknown>) => { status: number; json: unknown },
) {
  const posts: Record<string, unknown>[] = [];
  await page.route("**/api/forms/challenge", (route: Route) =>
    route.fulfill({
      json: {
        algorithm: "SHA-256",
        challenge: sha(SALT + NUMBER),
        maxnumber: 1000,
        salt: SALT,
        signature: "sig",
      },
    }),
  );
  await page.route(/\/api\/forms\/(registration|newsletter)\/$/, async (route: Route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    posts.push(body);
    const a = answer(body);
    await route.fulfill({ status: a.status, json: a.json });
  });
  return posts;
}

async function fillRegistration(page: Page) {
  await page.getByLabel("Vardas").fill("Vardenis");
  await page.getByLabel("Pavardė").fill("Pavardenis");
  await page.getByLabel("El. paštas").fill("vardenis@example.test");
  await page.getByLabel("Telefonas").fill("+370 600 00000");
}

test("registration: solves the challenge, posts JSON and confirms", async ({ page }) => {
  const posts = await mockApi(page, () => ({ status: 200, json: { ok: true } }));
  await page.goto("/stojantiesiems/#registracija");
  await fillRegistration(page);
  await page.getByRole("button", { name: "Siųsti registraciją" }).click();
  const status = page.locator("form[data-form=registration] [data-status]");
  await expect(status).toContainText("Jūsų registracija gauta");
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({
    locale: "lt",
    firstName: "Vardenis",
    email: "vardenis@example.test",
    website: "",
  });
  const solved = JSON.parse(atob(posts[0]?.altcha as string)) as { number: number; salt: string };
  expect(solved).toMatchObject({ number: NUMBER, salt: SALT });
  // The form is cleared so personal data does not stay on a shared screen.
  await expect(page.getByLabel("Vardas")).toHaveValue("");
});

test("registration: marks the fields the server rejects and focuses the first", async ({ page }) => {
  await mockApi(page, () => ({
    status: 422,
    json: { ok: false, error: "validation", fields: { phone: "invalid", email: "invalid" } },
  }));
  await page.goto("/stojantiesiems/");
  await fillRegistration(page);
  await page.getByRole("button", { name: "Siųsti registraciją" }).click();
  const phone = page.getByLabel("Telefonas");
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#f-phone-err")).toHaveText("Patikrinkite, ar reikšmė teisinga.");
  await expect(page.getByLabel("El. paštas")).toBeFocused();
  await expect(page.locator("form[data-form=registration] [data-status]")).toHaveText(
    "Patikrinkite pažymėtus laukus.",
  );
  // Values are kept so the visitor only corrects what is wrong.
  await expect(page.getByLabel("Vardas")).toHaveValue("Vardenis");
});

test("registration: explains rate limiting and server failure in English", async ({ page }) => {
  let n = 0;
  await mockApi(page, () =>
    n++ === 0
      ? { status: 429, json: { ok: false, error: "rate" } }
      : { status: 500, json: { ok: false, error: "server" } },
  );
  await page.goto("/en/admissions/");
  await page.getByLabel("First name").fill("A");
  await page.getByLabel("Last name").fill("B");
  await page.getByLabel("Email").fill("a@example.test");
  await page.getByLabel("Phone").fill("+370 600 00000");
  const send = page.getByRole("button", { name: /Send|Submit/ });
  const status = page.locator("form[data-form=registration] [data-status]");
  await send.click();
  await expect(status).toHaveText("Too many attempts. Please try again in a few minutes.");
  await send.click();
  await expect(status).toContainText("Sending failed");
});

test("newsletter: needs a topic, then asks to confirm by email", async ({ page }) => {
  const posts = await mockApi(page, () => ({ status: 200, json: { ok: true } }));
  await page.goto("/");
  const form = page.locator("form[data-form=newsletter]");
  await form.getByLabel("El. pašto adresas").fill("reader@example.test");
  await form.getByRole("button", { name: "Prenumeruoti" }).click();
  await expect(form.locator("[data-status]")).toHaveText("Pasirinkite bent vieną temą.");
  expect(posts).toHaveLength(0);
  await form.getByLabel("Skaitantiems").check();
  await form.getByLabel("Alumnams").check();
  await form.getByRole("button", { name: "Prenumeruoti" }).click();
  await expect(form.locator("[data-status]")).toContainText("patvirtinimo nuoroda");
  expect(posts[0]).toMatchObject({ email: "reader@example.test", list: ["readers", "alumni"] });
});

test("newsletter: says so when subscription is unavailable", async ({ page }) => {
  await mockApi(page, () => ({ status: 503, json: { ok: false, error: "unavailable" } }));
  await page.goto("/");
  const form = page.locator("form[data-form=newsletter]");
  await form.getByLabel("El. pašto adresas").fill("reader@example.test");
  await form.getByLabel("Stojantiesiems").check();
  await form.getByRole("button", { name: "Prenumeruoti" }).click();
  await expect(form.locator("[data-status]")).toContainText("RSS");
});

test("newsletter confirmation: the button confirms, and the token leaves the address bar", async ({
  page,
}) => {
  const token = "A".repeat(43);
  let received: unknown;
  await page.route("**/api/forms/newsletter/confirm/", async (route: Route) => {
    received = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto(`/naujienlaiskis/patvirtinimas/#${token}`);
  await expect(page).toHaveURL(/\/naujienlaiskis\/patvirtinimas\/$/);
  await page.getByRole("button", { name: "Patvirtinti prenumeratą" }).click();
  await expect(page.locator("[data-confirm-status]")).toHaveText("Prenumerata patvirtinta. Ačiū!");
  expect(received).toEqual({ token });
});

test("newsletter confirmation: explains a missing or expired link", async ({ page }) => {
  await page.goto("/en/newsletter/confirm/");
  await expect(page.locator("[data-confirm-status]")).toContainText("link in the confirmation email");
  await expect(page.getByRole("button", { name: "Confirm subscription" })).toBeHidden();

  await page.route("**/api/forms/newsletter/confirm/", (route: Route) =>
    route.fulfill({ status: 410, json: { ok: false, error: "expired" } }),
  );
  await page.goto("about:blank");
  await page.goto(`/en/newsletter/confirm/#${"B".repeat(43)}`);
  await page.getByRole("button", { name: "Confirm subscription" }).click();
  await expect(page.locator("[data-confirm-status]")).toContainText("expired");
});

test("contact form: sends the message and clears the fields", async ({ page }) => {
  const posts: Record<string, unknown>[] = [];
  await mockApi(page, () => ({ status: 200, json: { ok: true } }));
  await page.route(/\/api\/forms\/contact\/$/, async (route: Route) => {
    posts.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/kontaktai/#rasykite");
  const form = page.locator("form[data-form=contact]");
  await form.getByLabel("Vardas ir pavardė").fill("Vardenis Pavardenis");
  await form.getByLabel("El. paštas").fill("vardenis@example.test");
  await form.getByLabel("Tema").selectOption("accessibility");
  await form.getByLabel("Žinutė").fill("Pirma eilutė.\nAntra eilutė.");
  await form.getByRole("button", { name: "Siųsti žinutę" }).click();
  await expect(form.locator("[data-status]")).toContainText("Jūsų žinutė gauta");
  expect(posts[0]).toMatchObject({
    locale: "lt",
    name: "Vardenis Pavardenis",
    topic: "accessibility",
    message: "Pirma eilutė.\nAntra eilutė.",
    website: "",
  });
  await expect(form.getByLabel("Žinutė")).toHaveValue("");
});

test("contact form: says so plainly while the form is switched off, and marks a rejected field", async ({
  page,
}) => {
  let answer: { status: number; json: unknown } = { status: 503, json: { ok: false, error: "unavailable" } };
  await mockApi(page, () => ({ status: 200, json: { ok: true } }));
  await page.route(/\/api\/forms\/contact\/$/, (route: Route) => route.fulfill(answer));
  await page.goto("/en/contacts/#rasykite");
  const form = page.locator("form[data-form=contact]");
  await form.getByLabel("Full name").fill("A Person");
  await form.getByLabel("Email").fill("person@example.test");
  await form.getByLabel("Message").fill("Hello");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(form.locator("[data-status]")).toContainText("not working at the moment");
  // Nothing is lost when sending fails.
  await expect(form.getByLabel("Message")).toHaveValue("Hello");

  answer = { status: 422, json: { ok: false, error: "validation", fields: { message: "too_long" } } };
  await form.getByRole("button", { name: "Send message" }).click();
  const message = form.getByLabel("Message");
  await expect(message).toHaveAttribute("aria-invalid", "true");
  await expect(message).toBeFocused();
  await expect(form.locator(".field-error")).toHaveText("This text is too long.");
});

test("service rating: one press sends the vote, thanks the visitor and puts the buttons away", async ({
  page,
}) => {
  const posts: Record<string, unknown>[] = [];
  await mockApi(page, () => ({ status: 200, json: { ok: true } }));
  await page.route(/\/api\/forms\/rating\/$/, async (route: Route) => {
    posts.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/paslaugos/");
  const form = page.locator("form[data-form=rating]");
  await expect(form.getByRole("group", { name: "Ar šio puslapio informacija buvo naudinga?" })).toBeVisible();
  await form.getByRole("button", { name: "Ne", exact: true }).click();
  await expect(form.locator("[data-status]")).toHaveText("Ačiū už įvertinimą.");
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ service: "services", helpful: "no", locale: "lt" });
  expect(Object.keys(posts[0] ?? {}).sort()).toEqual(["altcha", "helpful", "locale", "service", "website"]);
  await expect(form.getByRole("button", { name: "Taip" })).toBeHidden();
});

test("service rating is on the English services page too", async ({ page }) => {
  await page.goto("/en/services/");
  await expect(page.getByRole("button", { name: "Yes", exact: true })).toBeVisible();
});
