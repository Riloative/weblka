import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRedirects, renderCaddy, routePaths } from "./redirects";

const root = new URL("../../../../deploy/", import.meta.url);
const parse = (...lines: string[]) => parseRedirects(lines.join("\n"));

describe("redirect list", () => {
  it("reads old and new addresses, skipping comments and empty lines", () => {
    const { redirects, problems } = parse("# comment", "", "/lt/senas-puslapis.html\t/stojantiesiems/");
    expect(problems).toEqual([]);
    expect(redirects).toEqual([{ from: "/lt/senas-puslapis.html", to: "/stojantiesiems/", line: 3 }]);
  });

  it("accepts news stories and CMS files as targets, and percent-encoded old addresses", () => {
    const { redirects, problems } = parse(
      "/lt/naujienos/123/sena.html\t/naujienos/2026/nauja/",
      "/uploads/dok/tvarka.pdf\t/cms-docs/tvarka.pdf",
      "/lt/%C5%A1ventes\t/renginiai/",
    );
    expect(problems).toEqual([]);
    expect(redirects[2]?.from).toBe("/lt/šventes");
  });

  it.each([
    ["no tab", "/a /stojantiesiems/", "expected"],
    ["relative old address", "a\t/stojantiesiems/", "must start with one /"],
    ["query string", "/index.php?page=a\t/stojantiesiems/", "cannot be matched"],
    ["home page", "/\t/stojantiesiems/", "home page"],
    ["a page of the new site", "/apie\t/stojantiesiems/", "page of the new site"],
    ["an English page of the new site", "/en/admissions/\t/stojantiesiems/", "page of the new site"],
    ["a folder of the new site", "/api/forms/x\t/stojantiesiems/", "folder the new site uses"],
    ["another website", "/a\thttps://example.com/", "must be on this site"],
    ["protocol-relative target", "/a\t//example.com/", "must be on this site"],
    ["unknown target", "/a\t/no-such-page/", "not a page in the route table"],
    ["bad encoding", "/a%ZZ\t/stojantiesiems/", "percent-encoding"],
  ])("refuses %s", (_name, line, message) => {
    const { redirects, problems } = parse(line);
    expect(redirects).toEqual([]);
    expect(problems[0]?.message).toContain(message);
  });

  it("refuses the same old address twice, with or without the final slash", () => {
    const { problems } = parse("/lt/a\t/apie/", "/lt/a/\t/studijos/");
    expect(problems).toEqual([{ line: 2, message: "/lt/a/ is already redirected on line 1" }]);
  });

  it("refuses a redirect that leads to another redirect", () => {
    const { problems } = parse("/naujienos/sena/\t/naujienos/2026/nauja/", "/lt/a\t/naujienos/sena/");
    expect(problems).toEqual([{ line: 2, message: "/naujienos/sena/ is itself redirected on line 1" }]);
  });
});

describe("web server table", () => {
  it("matches pages with and without the final slash, files exactly, and encodes the target", () => {
    const { redirects } = parse(
      "/lt/apie-mus/\t/apie/",
      "/uploads/a.pdf\t/cms-docs/a.pdf",
      "/lt/x\t/naujienos/2026/šventė/",
    );
    expect(renderCaddy(redirects)).toBe(
      [
        "# Generated from deploy/redirects.tsv by `pnpm redirects`. Do not edit by hand.",
        "# 3 old addresses.",
        "map {path} {moved_to} {",
        '\t"/lt/apie-mus" "/apie/"',
        '\t"/lt/apie-mus/" "/apie/"',
        '\t"/lt/x" "/naujienos/2026/%C5%A1vent%C4%97/"',
        '\t"/lt/x/" "/naujienos/2026/%C5%A1vent%C4%97/"',
        '\t"/uploads/a.pdf" "/cms-docs/a.pdf"',
        '\tdefault ""',
        "}",
        "",
      ].join("\n"),
    );
  });

  it("redirects a folder of old files as a pattern, after the exact addresses", () => {
    const { redirects, problems } = parse(
      "/uploads/Finansines%20ataskaitos/2011%20m/*\t/administracine-informacija/",
      "/uploads/Erasmus+/*\t/studijos/tarptautines-studijos/",
      "/lt/apie-mus/\t/apie/",
    );
    expect(problems).toEqual([]);
    expect(redirects[0]).toMatchObject({ from: "/uploads/Finansines ataskaitos/2011 m/*", folder: true });
    expect(renderCaddy(redirects).split("\n").slice(3, 7)).toEqual([
      '\t"/lt/apie-mus" "/apie/"',
      '\t"/lt/apie-mus/" "/apie/"',
      '\t`~^/uploads/Erasmus\\+/[^/]+$` "/studijos/tarptautines-studijos/"',
      '\t`~^/uploads/Finansines ataskaitos/2011 m/[^/]+$` "/administracine-informacija/"',
    ]);
  });

  it("allows folder lines only inside the old uploads folder, and no stray pattern characters", () => {
    for (const line of [
      "/lt/*\t/apie/",
      "/uploads/*\t/apie/",
      "/uploads/a`b/*\t/apie/",
      "/uploads/a*b.pdf\t/apie/",
      "/lt/a b/\t/apie/",
    ])
      expect(parse(line).problems, line).toHaveLength(1);
  });

  it("knows English pages under /en", () => {
    expect(routePaths().has("/en/admissions/")).toBe(true);
    expect(routePaths().has("/admissions/")).toBe(false);
  });
});

describe("the committed files", () => {
  const list = readFileSync(new URL("redirects.tsv", root), "utf8");
  it("deploy/redirects.tsv has no problems", () => {
    expect(parseRedirects(list).problems).toEqual([]);
  });
  it("deploy/caddy/redirects.caddy is up to date (run `pnpm redirects`)", () => {
    expect(readFileSync(new URL("caddy/redirects.caddy", root), "utf8")).toBe(
      renderCaddy(parseRedirects(list).redirects),
    );
  });
});
