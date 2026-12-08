/**
 * Tidies what Microsoft Word puts on the clipboard so that the editor keeps its structure.
 *
 * Word does not send real lists: each list item is a paragraph marked `mso-list:l0 level2 …` that starts with a
 * typed bullet or number. Left alone, the editor stores "·        text" paragraphs. This turns runs of such
 * paragraphs into nested <ul>/<ol>, marks a table's bold first row as its header row, and turns Word's left
 * margin into the editor's indent. Fonts, sizes and colours are not carried: the website's design sets those.
 *
 * Works on a parsed document and changes it in place. No editor code here, so it can be tested on its own.
 */
const LIST = /mso-list:\s*l(\d+)\s+level(\d+)/i;
const ORDERED = /^\s*(?:\d+|[a-z]{1,3}|[ivxlc]+)[.)]/i;

const styleOf = (el: Element) => el.getAttribute("style") ?? "";

/** True for content that came from Word (desktop). Word Online and other sources already send real lists. */
export const isWordHtml = (html: string) => /mso-|class="?Mso|urn:schemas-microsoft-com:office/i.test(html);

function markerOf(p: Element): string {
  const marker = Array.from(p.querySelectorAll("span")).find((s) => /mso-list:\s*Ignore/i.test(styleOf(s)));
  const text = marker?.textContent ?? "";
  // Remove the typed bullet together with the font wrapper Word puts around it.
  let node: Element | null = marker ?? null;
  while (node && node.parentElement && node.parentElement !== p && node.parentElement.textContent === text)
    node = node.parentElement;
  node?.remove();
  return text;
}

function buildLists(doc: Document) {
  const items = Array.from(doc.body.querySelectorAll("p, h1, h2, h3, h4, h5, h6")).filter((el) =>
    LIST.test(styleOf(el)),
  );
  const done = new Set<Element>();
  for (const first of items) {
    if (done.has(first)) continue;
    // One run: paragraphs of the same Word list that follow each other directly.
    const run: Element[] = [];
    const listId = (el: Element) => LIST.exec(styleOf(el))?.[1];
    for (let el: Element | null = first; el && listId(el) === listId(first); el = el.nextElementSibling)
      run.push(el);
    run.forEach((el) => done.add(el));

    // stack[i] is the open list at depth i + 1.
    const stack: { list: Element; last: Element | null }[] = [];
    let root: Element | null = null;
    for (const p of run) {
      const level = Math.max(1, Number(LIST.exec(styleOf(p))?.[2] ?? 1));
      const tag = ORDERED.test(markerOf(p)) ? "ol" : "ul";
      while (stack.length > level) stack.pop();
      while (stack.length < level) {
        const list = doc.createElement(tag);
        const parent = stack[stack.length - 1];
        if (parent) {
          // A deeper level hangs under the item before it; a list that starts deep gets an empty item to hang on.
          if (!parent.last) parent.last = parent.list.appendChild(doc.createElement("li"));
          parent.last.appendChild(list);
        } else if (!root) root = list;
        stack.push({ list, last: null });
      }
      const top = stack[stack.length - 1];
      if (!top) continue;
      const li = doc.createElement("li");
      while (p.firstChild) li.appendChild(p.firstChild);
      top.list.appendChild(li);
      top.last = li;
    }
    if (root) first.replaceWith(root);
    run.slice(1).forEach((p) => p.remove());
  }
}

/** A first row whose every cell is bold (or a row Word marked as a repeating header) becomes the header row. */
function markHeaderRows(doc: Document) {
  for (const table of Array.from(doc.body.querySelectorAll("table"))) {
    const row = table.querySelector("tr");
    if (!row || row.querySelector("th")) continue;
    const cells = Array.from(row.children).filter((c) => c.tagName === "TD");
    const inHead = row.parentElement?.tagName === "THEAD";
    const allBold =
      cells.length > 0 &&
      cells.every((cell) => {
        const text = (cell.textContent ?? "").trim();
        const bold = Array.from(cell.querySelectorAll("b, strong"))
          .map((b) => b.textContent ?? "")
          .join("")
          .trim();
        return text !== "" && bold.length >= text.length;
      });
    if (!inHead && !allBold) continue;
    for (const cell of cells) {
      const th = doc.createElement("th");
      for (const name of ["colspan", "rowspan"]) {
        const value = cell.getAttribute(name);
        if (value) th.setAttribute(name, value);
      }
      while (cell.firstChild) th.appendChild(cell.firstChild);
      cell.replaceWith(th);
    }
  }
}

/** Word indents with a left margin (36pt per step); the editor reads padding (40px per step). */
function keepIndent(doc: Document) {
  for (const p of Array.from(doc.body.querySelectorAll("p"))) {
    if (p.closest("li, td, th")) continue;
    const margin = /margin-left:\s*([\d.]+)(pt|cm|in)/i.exec(styleOf(p));
    if (!margin) continue;
    const points = Number(margin[1]) * (margin[2] === "cm" ? 28.35 : margin[2] === "in" ? 72 : 1);
    const steps = Math.min(6, Math.round(points / 36));
    if (steps > 0) p.setAttribute("style", `${styleOf(p)};padding-inline-start:${steps * 40}px`);
  }
}

export function tidyWordDocument(doc: Document): void {
  buildLists(doc);
  markHeaderRows(doc);
  keepIndent(doc);
  // Word's empty <o:p></o:p> markers.
  for (const el of Array.from(doc.body.querySelectorAll("*")))
    if (el.tagName.toLowerCase() === "o:p" && (el.textContent ?? "").trim() === "") el.remove();
}
