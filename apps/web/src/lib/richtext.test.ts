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

  it("shows the editor's brand colours as classes and ignores any other colour name", () => {
    const t = (text: string, color: unknown, format = 0) => ({ type: "text", text, format, $: { color } });
    const html = richTextToHtml({
      root: {
        children: [
          {
            type: "paragraph",
            children: [
              t("auksas", "gold", 1),
              t("sidabras", "silver"),
              t("alyva", "olive"),
              t("žymeklis", "mark-gold"),
              t("purpuras", "mark-purple"),
              t("kita", 'x" onclick="alert(1)'),
              t("raudona", "red"),
              t("skaičius", 7),
            ],
          },
        ],
      },
    });
    expect(html).toBe(
      '<p><span class="tc-gold"><strong>auksas</strong></span><span class="tc-silver">sidabras</span>' +
        '<span class="tc-olive">alyva</span><mark class="tc-mark-gold">žymeklis</mark>' +
        '<mark class="tc-mark-purple">purpuras</mark>kitaraudonaskaičius</p>',
    );
  });

  it("keeps what a Word paste brings: underline, strikethrough, alignment, indents, nested lists and tables", () => {
    const cell = (text: string, more: object = {}, format = "") => ({
      type: "tablecell",
      ...more,
      children: [{ type: "paragraph", format, children: [t(text)] }],
    });
    const html = richTextToHtml(
      doc(
        { type: "paragraph", format: "center", children: [t("pabraukta", 8), t("perbraukta", 4)] },
        { type: "paragraph", format: "justify", indent: 2, children: [t("įtrauka")] },
        { type: "paragraph", format: "left", indent: 99, children: [t("riba")] },
        { type: "heading", tag: "h2", format: "right", children: [t("Dešinėje")] },
        {
          type: "list",
          listType: "bullet",
          children: [
            { type: "listitem", children: [t("vienas")] },
            {
              type: "listitem",
              children: [
                {
                  type: "list",
                  listType: "number",
                  children: [{ type: "listitem", children: [t("vidinis")] }],
                },
              ],
            },
            { type: "listitem", children: [t("du")] },
          ],
        },
        {
          type: "table",
          children: [
            {
              type: "tablerow",
              children: [cell("Kursas", { headerState: 3 }), cell("Trukmė", { headerState: 1 }, "center")],
            },
            { type: "tablerow", children: [cell("BVK", { headerState: 2 }), cell("32 savaitės")] },
            { type: "tablerow", children: [cell("Sujungta", { colSpan: 2, rowSpan: 1 })] },
          ],
        },
      ),
    );
    expect(html).toBe(
      '<p class="ta-center"><u>pabraukta</u><s>perbraukta</s></p>' +
        '<p class="ta-justify indent-2">įtrauka</p><p class="indent-6">riba</p>' +
        '<h2 class="ta-right">Dešinėje</h2>' +
        "<ul><li>vienas<ol><li>vidinis</li></ol></li><li>du</li></ul>" +
        '<div class="table-wrap" tabindex="0"><table><thead><tr><th scope="col">Kursas</th>' +
        '<th scope="col" class="ta-center">Trukmė</th></tr></thead><tbody>' +
        '<tr><th scope="row">BVK</th><td>32 savaitės</td></tr><tr><td colspan="2">Sujungta</td></tr></tbody></table></div>',
    );
  });

  it("never lets a table attribute or class carry what an editor typed", () => {
    const html = richTextToHtml(
      doc({
        type: "table",
        children: [
          {
            type: "tablerow",
            children: [
              {
                type: "tablecell",
                colSpan: '2" onmouseover="x',
                children: [{ type: "paragraph", format: 'center" onclick="x', children: [t("a")] }],
              },
            ],
          },
        ],
      }),
    );
    expect(html).toBe(
      '<div class="table-wrap" tabindex="0"><table><tbody><tr><td>a</td></tr></tbody></table></div>',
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
