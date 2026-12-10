import { expect, test, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// The content security policy is set by the web server (deploy/caddy/web.Caddyfile). The test server here does not
// send it, so these tests add that exact policy to every page and fail on anything the browser then blocks.
const ROOT = join(import.meta.dirname, "../../../..");
const DIST = join(import.meta.dirname, "../../dist");
const caddy = readFileSync(join(ROOT, "deploy/caddy/web.Caddyfile"), "utf8");
const POLICY = /Content-Security-Policy "([^"]+)"/.exec(caddy)?.[1] ?? "";

function listPages(dir: string, base = ""): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listPages(full, `${base}/${name}`);
    return name === "index.html" ? [`${base}/`] : [];
  });
}
const pages = listPages(DIST).sort();

/** Serves pages with the production policy and collects what the browser refuses. */
async function underPolicy(page: Page): Promise<string[]> {
  const blocked: string[] = [];
  await page.route(
    (url) => url.pathname.endsWith("/"),
    async (route) => {
      const res = await route.fetch();
      await route.fulfill({
        response: res,
        headers: { ...res.headers(), "content-security-policy": POLICY },
      });
    },
  );
  await page.exposeFunction("__blocked", (what: string) => blocked.push(what));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      const report = (window as unknown as { __blocked: (s: string) => void }).__blocked;
      report(`${e.violatedDirective}: ${e.blockedURI || "inline"} (${e.sourceFile ?? ""}:${e.lineNumber})`);
    });
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && /Content Security Policy/i.test(msg.text())) blocked.push(msg.text());
  });
  return blocked;
}

test("the policy is strict: nothing inline, nothing from elsewhere", () => {
  expect(POLICY).toContain("default-src 'none'");
  expect(POLICY).not.toContain("unsafe-inline");
  expect(POLICY).not.toContain("unsafe-eval'; ");
  // The only outside address: YouTube's privacy-enhanced player, in a frame, after a click in Videoteka (owner).
  expect(POLICY.replace("frame-src https://www.youtube-nocookie.com;", "")).not.toMatch(/https?:|\*/);
  expect(POLICY).toContain("frame-ancestors 'none'");
});

test("the one allowed inline script is exactly the one in the pages", () => {
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const inline = [
    ...html.matchAll(/<script(?![^>]*\b(?:src|type="application\/ld\+json"))[^>]*>([\s\S]*?)<\/script>/g),
  ];
  expect(inline).toHaveLength(1);
  const hash = createHash("sha256")
    .update(inline[0]?.[1] ?? "")
    .digest("base64");
  expect(POLICY).toContain(`'sha256-${hash}'`);
});

test("no page contains inline styles or event handlers", () => {
  for (const url of pages) {
    const html = readFileSync(join(DIST, url, "index.html"), "utf8");
    expect(html, url).not.toMatch(/<style[\s>]/);
    expect(html, url).not.toMatch(/<[^>]+\sstyle="/);
    expect(html, url).not.toMatch(/<[^>]+\son[a-z]+="/);
  }
});

test("every page loads under the policy with nothing blocked", async ({ page }) => {
  test.slow();
  const blocked = await underPolicy(page);
  for (const url of pages) {
    await page.goto(url);
    // Styles applied (the header is laid out) and scripts ran (the no-js marker is gone).
    await expect(page.locator("html")).not.toHaveClass(/no-js/);
    await expect(page.locator("header.hdr")).toBeVisible();
  }
  expect(blocked).toEqual([]);
});

test("menu, search and forms work under the policy", async ({ page }) => {
  const blocked = await underPolicy(page);
  await page.goto("/");
  await page.locator("[data-nav-toggle]").click();
  await expect(page.locator(".menu")).toHaveAttribute("data-open", "true");

  // Search loads its index as WebAssembly: the reason for 'wasm-unsafe-eval'.
  await page.goto("/paieska/?q=akademija");
  await expect(page.locator("[data-results] li").first()).toBeVisible();

  // A form: challenge and post go to the site's own address.
  await page.route("**/api/forms/challenge", (route) =>
    route.fulfill({
      json: {
        algorithm: "SHA-256",
        challenge: createHash("sha256").update("s1").digest("hex"),
        maxnumber: 10,
        salt: "s",
        signature: "x",
      },
    }),
  );
  await page.route(/\/api\/forms\/rating\/$/, (route) => route.fulfill({ json: { ok: true } }));
  await page.goto("/paslaugos/");
  await page.getByRole("button", { name: "Taip", exact: true }).click();
  await expect(page.locator("form[data-form=rating] [data-status]")).toHaveText("Ačiū už įvertinimą.");
  expect(blocked).toEqual([]);
});

test("a video plays on the page only after a click, in the one allowed frame", async ({ page }) => {
  const blocked = await underPolicy(page);
  const outside: string[] = [];
  await page.route(/^https:\/\/[^/]*(youtube|ytimg|google)[^/]*\//, (route) => {
    outside.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<title>player</title>" });
  });
  await page.goto("/naujienos/videoteka/");
  await expect(page.locator(".video-list li").first()).toBeVisible();
  expect(outside).toEqual([]);
  await expect(page.locator("iframe")).toHaveCount(0);

  const first = page.locator(".video-list li").first();
  const id = await first.getAttribute("data-video");
  await first.locator("a").click();
  const frame = first.locator("iframe");
  await expect(frame).toHaveAttribute("src", `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`);
  await expect(frame).toHaveAttribute("title", /\S/);
  await expect(frame).toBeFocused();
  await expect.poll(() => outside.length).toBeGreaterThan(0);
  expect(outside.every((url) => url.startsWith("https://www.youtube-nocookie.com/embed/"))).toBe(true);
  expect(blocked).toEqual([]);
});
