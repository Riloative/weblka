import { describe, expect, it } from "vitest";
import { ROUTES, href, linkLocale, switchHref } from "./routes";

describe("routes", () => {
  it("every path starts and ends with a slash (or is a file)", () => {
    for (const r of Object.values(ROUTES)) {
      for (const p of [r.lt, r.en]) {
        if (p === null) continue;
        expect(p.startsWith("/")).toBe(true);
        expect(p.endsWith("/") || p.endsWith(".xml")).toBe(true);
      }
    }
  });
  it("has no duplicate paths within a language", () => {
    for (const l of ["lt", "en"] as const) {
      const paths = Object.values(ROUTES).flatMap((r) => (r[l] === null ? [] : [r[l]]));
      expect(new Set(paths).size).toBe(paths.length);
    }
  });
  it("Lithuanian slugs contain no diacritics", () => {
    for (const r of Object.values(ROUTES)) expect(r.lt).toMatch(/^[a-z0-9/.-]+$/);
  });
  it("builds links per language", () => {
    expect(href("admissions", "lt")).toBe("/stojantiesiems/");
    expect(href("admissions", "en")).toBe("/en/admissions/");
    expect(href("admissions", "en", "#registracija")).toBe("/en/admissions/#registracija");
    expect(href("home", "en")).toBe("/en/");
  });
  it("falls back to the Lithuanian page when there is no English one", () => {
    expect(href("instLegal", "en")).toBe("/teisine-informacija/");
    expect(linkLocale("instLegal", "en")).toBe("lt");
  });
  it("language switcher goes to the twin page or the other home page", () => {
    expect(switchHref("admissions", "en")).toBe("/en/admissions/");
    expect(switchHref("admissions", "lt")).toBe("/stojantiesiems/");
    expect(switchHref("instLegal", "en")).toBe("/en/");
  });
});
