import { describe, expect, it } from "vitest";
import { mapNews, vilniusDate } from "./cms";

describe("CMS content mapping", () => {
  const base = {
    id: 1,
    title: { lt: "Antraštė", en: null },
    slug: { lt: "antraste", en: null },
    lead: { lt: "Įvadas." },
    publishedAt: "2026-12-31T22:30:00.000Z",
    category: "research",
  };

  it("uses the Lithuanian calendar date, not UTC", () => {
    expect(vilniusDate("2026-12-31T22:30:00.000Z")).toBe("2027-01-01");
    expect(vilniusDate("2026-06-30T20:59:00.000Z")).toBe("2026-06-30");
    expect(vilniusDate("2026-06-30T21:00:00.000Z")).toBe("2026-07-01");
  });

  it("maps a Lithuanian-only story with no English version", () => {
    expect(mapNews(base)).toMatchObject({
      slug: "antraste",
      date: "2027-01-01",
      category: "Mokslas",
      en: null,
    });
  });

  it("offers English only when headline, slug and introduction are all there", () => {
    const partial = { ...base, title: { lt: "Antraštė", en: "Headline" } };
    expect(mapNews(partial)?.en).toBeNull();
    const full = {
      ...partial,
      slug: { lt: "antraste", en: "headline" },
      lead: { lt: "Įvadas.", en: "Lead." },
    };
    expect(mapNews(full)?.en).toMatchObject({ slug: "headline", title: "Headline", category: "Research" });
  });

  it("skips stories that lack required Lithuanian fields", () => {
    expect(mapNews({ ...base, lead: {} })).toBeNull();
  });
});
