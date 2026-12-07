import { describe, expect, it } from "vitest";
import { CONTENT_PAGES, contentFor, contentProblems, type ContentPage } from "./content";
import { PAGES } from "./pages";

describe("text pages kept in the repository", () => {
  it("has no problems: known routes, safe links, nothing pointing at the previous site", () => {
    expect(contentProblems()).toEqual([]);
  });

  it("belongs only to pages of kind 'article' and to the institutional sections", () => {
    const articles = new Set<string>(PAGES.filter((p) => p.kind === "article").map((p) => p.route));
    const stray = CONTENT_PAGES.filter((p) => !articles.has(p.route) && !p.route.startsWith("inst"));
    expect(stray.map((p) => p.route)).toEqual([]);
  });

  it("finds a page's text by route and language", () => {
    expect(contentFor("prepare", "lt")?.blocks.length).toBeGreaterThan(3);
    expect(contentFor("prepare", "en")?.blocks.length).toBeGreaterThan(3);
    expect(contentFor("home", "lt")).toBeNull();
  });

  it("reports what is wrong with a bad file", () => {
    const bad = {
      route: "nowhere",
      sources: ["old page"],
      lt: {
        blocks: [
          {
            t: "p",
            c: [
              { s: "x", a: "http://plain.example/" },
              { s: "y", a: "https://www.lka.lt/uploads/a.pdf" },
            ],
          },
          { t: "p", c: [{ s: "z", r: "missing" }] },
          { t: "table", caption: " ", rows: [[["a"], ["b"]], [["c"]]] },
          { t: "faq", items: [{ q: "q", a: [{ t: "h", level: 2, c: "no" }] }] },
        ],
      },
    } as unknown as ContentPage;
    const found = contentProblems([bad], ["bad.json"]).join("\n");
    for (const part of [
      'unknown route "nowhere"',
      "is not a path",
      "is not https, mailto or tel",
      "link to the previous site",
      'unknown route "missing"',
      "without a caption",
      "rows of different lengths",
      "heading inside a fold-out section",
    ])
      expect(found).toContain(part);
  });
});
