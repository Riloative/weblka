import { describe, expect, it } from "vitest";
import lt from "../i18n/lt.json";
import en from "../i18n/en.json";
import { format, formatDate, isoDate, localizePath, splitLocale, t } from "./i18n";

describe("message files", () => {
  it("have identical keys in Lithuanian and English", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(lt).sort());
  });
  it("store text in NFC so diacritics are single characters", () => {
    for (const value of [...Object.values(lt), ...Object.values(en)])
      expect(value).toBe(value.normalize("NFC"));
  });
  it("keep Lithuanian diacritics and typographic quotes in known strings", () => {
    expect(lt["site.name"]).toBe("Generolo Jono Žemaičio Lietuvos karo akademija");
    expect(lt["footer.slogan"]).toContain("–");
    expect(lt["inst.faq"]).toBe("Dažniausiai užduodami klausimai");
  });
});

describe("plural forms", () => {
  const key = "plural.step";
  it.each([
    [1, "1 žingsnis"],
    [2, "2 žingsniai"],
    [9, "9 žingsniai"],
    [10, "10 žingsnių"],
    [11, "11 žingsnių"],
    [21, "21 žingsnis"],
    [22, "22 žingsniai"],
    [0, "0 žingsnių"],
  ])("Lithuanian %i", (count, expected) => {
    expect(t("lt", key, { count })).toBe(expected);
  });
  it("English", () => {
    expect(t("en", key, { count: 1 })).toBe("1 step");
    expect(t("en", key, { count: 4 })).toBe("4 steps");
  });
});

describe("format", () => {
  it("fills placeholders and leaves unknown ones visible", () => {
    expect(format("© {year} LKA {missing}", { year: 2026 }, "lt")).toBe("© 2026 LKA {missing}");
  });
});

describe("dates", () => {
  const d = new Date("2026-12-02T10:00:00Z");
  it("Lithuanian long date", () => expect(formatDate(d, "lt")).toBe("2026 m. gruodžio 2 d."));
  it("English long date", () => expect(formatDate(d, "en")).toBe("2 December 2026"));
  it("ISO date uses Vilnius time", () => {
    expect(isoDate(new Date("2026-12-02T23:30:00Z"))).toBe("2026-12-03");
  });
});

describe("paths", () => {
  it("localizes", () => {
    expect(localizePath("/", "lt")).toBe("/");
    expect(localizePath("/", "en")).toBe("/en/");
    expect(localizePath("/stojantiesiems/", "en")).toBe("/en/stojantiesiems/");
  });
  it("splits", () => {
    expect(splitLocale("/en/")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/naujienos/")).toEqual({ locale: "lt", path: "/naujienos/" });
    expect(splitLocale("/english-course/")).toEqual({ locale: "lt", path: "/english-course/" });
  });
});
