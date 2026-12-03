import { describe, expect, it } from "vitest";
import { richTextToHtml, safeUrl } from "./richtext";

const t = (text: string, format = 0) => ({ type: "text", text, format });
const doc = (...children: unknown[]) => ({ root: { type: "root", children } });

describe("CMS rich text to HTML", () => {
  it("renders paragraphs, emphasis, headings, lists and quotes", () => {
    const html = richTextToHtml(
      doc(
        { type: "heading", tag: "h1", children: [t("Antraštė")] },
        {
          type: "paragraph",
          children: [
            t("Paprastas, "),
            t("paryškintas", 1),
            t(" ir "),
            t("abu", 3),
            { type: "linebreak" },
            t("nauja eilutė"),
          ],
        },
        { type: "list", listType: "number", children: [{ type: "listitem", children: [t("vienas")] }] },
        { type: "list", listType: "bullet", children: [{ type: "listitem", children: [t("du")] }] },
        { type: "quote", children: [t("Citata")] },
        { type: "paragraph", children: [] },
      ),
    );
    expect(html).toBe(
      "<h2>Antraštė</h2><p>Paprastas, <strong>paryškintas</strong> ir <em><strong>abu</strong></em><br>nauja eilutė</p>" +
        "<ol><li>vienas</li></ol><ul><li>du</li></ul><blockquote><p>Citata</p></blockquote>",
    );
  });

  it("escapes everything an editor types", () => {
    const html = richTextToHtml(
      doc({ type: "paragraph", children: [t('<script>alert("x")</script> & co')] }),
    );
    expect(html).toBe("<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; co</p>");
  });

  it("keeps safe links and drops dangerous ones, leaving the text", () => {
    const link = (url: string) => ({ type: "link", fields: { url }, children: [t("nuoroda")] });
    expect(richTextToHtml(doc(link("/stojantiesiems/")))).toBe('<a href="/stojantiesiems/">nuoroda</a>');
    expect(richTextToHtml(doc(link("https://example.lt/a?b=1&c=2")))).toBe(
      '<a href="https://example.lt/a?b=1&amp;c=2" rel="noopener noreferrer">nuoroda</a>',
    );
    for (const bad of [
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "data:text/html,x",
      "//evil.test",
      "vbscript:x",
    ]) {
      expect(richTextToHtml(doc(link(bad)))).toBe("nuoroda");
    }
    expect(safeUrl('https://a.test/"onmouseover="x')).toBe('https://a.test/"onmouseover="x');
    expect(richTextToHtml(doc(link('https://a.test/"onmouseover="x')))).not.toContain('"onmouseover');
  });

  it("reduces unknown nodes to their text and tolerates empty input", () => {
    expect(richTextToHtml(doc({ type: "mystery", html: "<b>x</b>", children: [t("tekstas")] }))).toBe(
      "tekstas",
    );
    expect(richTextToHtml(null)).toBe("");
    expect(richTextToHtml({})).toBe("");
  });
});
