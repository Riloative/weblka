// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isWordHtml, tidyWordDocument } from "../src/editor/wordHtml";

/** What Word for Windows puts on the clipboard: headings, formatted text, two lists, a table, an indented paragraph. */
const sample = readFileSync(join(process.cwd(), "tests/word-sample.html"), "utf8");

const tidy = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  tidyWordDocument(doc);
  return doc;
};
const texts = (els: Iterable<Element>) => Array.from(els).map((e) => (e.textContent ?? "").trim());

describe("text pasted from Word", () => {
  it("is recognised, and ordinary web content is not", () => {
    expect(isWordHtml(sample)).toBe(true);
    expect(isWordHtml("<p>Tekstas iš <b>naršyklės</b></p><ul><li>a</li></ul>")).toBe(false);
  });

  it("turns Word's list paragraphs into real, nested lists without the typed bullets", () => {
    const doc = tidy(sample);
    const lists = Array.from(doc.body.children).filter((e) => e.tagName === "UL" || e.tagName === "OL");
    expect(lists.map((l) => l.tagName)).toEqual(["UL", "OL"]);
    const [bullets, numbers] = lists as [Element, Element];
    expect(bullets.children.length).toBe(2);
    expect(bullets.children[0]!.querySelector("ul > li")?.textContent?.trim()).toBe("Vidinis punktas");
    const own = bullets.children[0]!.cloneNode(true) as Element;
    own.querySelector("ul")?.remove();
    expect(own.textContent?.trim()).toBe("Pirmas punktas");
    expect(bullets.children[1]!.textContent?.trim()).toBe("Antras punktas");
    expect(texts(numbers.children)).toEqual(["Numeruotas vienas", "Numeruotas du"]);
    expect(doc.body.textContent).not.toMatch(/[·]|\bo /);
    expect(doc.body.querySelectorAll("p[style*='mso-list']").length).toBe(0);
  });

  it("makes a bold first row the table's header row and keeps merged cells", () => {
    const doc = tidy(sample);
    const rows = doc.body.querySelectorAll("table tr");
    expect(texts(rows[0]!.querySelectorAll("th"))).toEqual(["Kursas", "Trukmė"]);
    expect(rows[1]!.querySelectorAll("th").length).toBe(0);
    expect(rows[2]!.querySelector("td")?.getAttribute("colspan")).toBe("2");
  });

  it("leaves a table without a bold first row alone", () => {
    const doc = tidy(
      "<table><tr><td><p class=MsoNormal>a</p></td><td><p class=MsoNormal><b>b</b></p></td></tr></table>",
    );
    expect(doc.body.querySelectorAll("th").length).toBe(0);
  });

  it("keeps a paragraph's indent in the form the editor reads", () => {
    const doc = tidy(sample);
    const indented = Array.from(doc.body.querySelectorAll("p")).find((p) =>
      p.textContent?.includes("Įtraukta"),
    );
    expect(indented?.getAttribute("style")).toContain("padding-inline-start:40px");
  });

  it("keeps the rest as it was: headings, emphasis, alignment, links", () => {
    const doc = tidy(sample);
    expect(texts(doc.body.querySelectorAll("h1, h2"))).toEqual(["Antraštė iš Word", "Sąrašai", "Lentelė"]);
    expect(doc.body.querySelector("u")?.textContent).toBe("pabrauktu");
    expect(doc.body.querySelector("p[align=center]")?.textContent?.trim()).toBe("Centruota eilutė");
    expect(doc.body.querySelector("a")?.getAttribute("href")).toBe("https://www.kam.lt/");
  });
});
