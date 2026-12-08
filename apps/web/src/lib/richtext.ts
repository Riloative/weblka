/**
 * Turns rich text from the CMS (Lexical editor JSON) into HTML for the static site.
 *
 * Written as an allowlist: only the node types and URL schemes named here produce markup, all text is escaped,
 * and anything unknown is reduced to its text. Whatever is stored in the CMS, the site cannot emit a script.
 */
export interface RichNode {
  type?: string;
  tag?: string;
  text?: string;
  /** Text nodes: bit flags (bold, italic, …). Block nodes: alignment ("center", "right", "justify"). */
  format?: number | string;
  /** Text nodes: what the editor's colour menu stored, e.g. { color: "gold" }. */
  $?: { color?: unknown };
  /** Block nodes: indent steps. */
  indent?: number;
  listType?: string;
  /** Table cells: 1 = header of a column, 2 = header of a row, 3 = both. */
  headerState?: number;
  colSpan?: number;
  rowSpan?: number;
  fields?: { url?: string; newTab?: boolean };
  children?: RichNode[];
  /** Upload nodes: which collection the file is in, and the file's record. */
  relationTo?: string;
  value?: unknown;
}

/** Renders an uploaded image or document placed in the text. Returns HTML it has escaped itself, or "" to skip. */
export type UploadRenderer = (relationTo: string, value: unknown) => string;

export const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Lexical text format bit flags.
const FORMATS: [number, string][] = [
  [1, "strong"],
  [2, "em"],
  [4, "s"],
  [8, "u"],
  [32, "sub"],
  [64, "sup"],
];

/** Site paths, web addresses, email and phone links only. Everything else (javascript:, data:, …) is refused. */
export function safeUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (/^\/(?!\/)/.test(u) || /^#[\w-]*$/.test(u)) return u;
  return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : null;
}

/**
 * The brand colours an editor can pick (apps/cms/src/editor/index.ts; keep in step). A name not listed here is
 * ignored, so nothing from the CMS reaches a class attribute. Styled in styles/k1/pages.css.
 */
const TEXT_COLOURS = new Set(["gold", "silver", "olive"]);
const HIGHLIGHTS = new Set(["mark-gold", "mark-purple"]);

function text(node: RichNode): string {
  let out = esc(node.text ?? "");
  const format = typeof node.format === "number" ? node.format : 0;
  for (const [bit, tag] of FORMATS) if (format & bit) out = `<${tag}>${out}</${tag}>`;
  const colour = node.$?.color;
  if (typeof colour !== "string" || out === "") return out;
  if (TEXT_COLOURS.has(colour)) return `<span class="tc-${colour}">${out}</span>`;
  if (HIGHLIGHTS.has(colour)) return `<mark class="tc-${colour}">${out}</mark>`;
  return out;
}

/**
 * Alignment and indent as class names (the site's policy allows no inline styles). Left and "start" are the default.
 * Styled in styles/k1/pages.css.
 */
function layout(node: RichNode): string {
  const classes: string[] = [];
  if (node.format === "center" || node.format === "right" || node.format === "justify")
    classes.push(`ta-${node.format}`);
  else if (node.format === "end") classes.push("ta-right");
  const indent = Math.min(6, Math.max(0, Math.trunc(Number(node.indent) || 0)));
  if (indent > 0) classes.push(`indent-${indent}`);
  return classes.length ? ` class="${classes.join(" ")}"` : "";
}

const span = (name: string, value: unknown) => {
  const n = Math.trunc(Number(value) || 1);
  return n > 1 && n <= 50 ? ` ${name}="${n}"` : "";
};

type Ctx = { upload?: UploadRenderer | undefined };

const kids = (node: RichNode, ctx: Ctx): string => (node.children ?? []).map((c) => render(c, ctx)).join("");

function render(node: RichNode, ctx: Ctx): string {
  switch (node.type) {
    case "text":
      return text(node);
    case "linebreak":
      return "<br>";
    case "paragraph": {
      const inner = kids(node, ctx);
      return inner.trim() === "" ? "" : `<p${layout(node)}>${inner}</p>`;
    }
    case "heading": {
      // The page already has its h1 (the title); body headings start at h2 and stop at h4.
      const level = Math.min(4, Math.max(2, Number(/^h([1-6])$/.exec(node.tag ?? "")?.[1] ?? 2)));
      return `<h${level}${layout(node)}>${kids(node, ctx)}</h${level}>`;
    }
    case "quote":
      return `<blockquote><p>${kids(node, ctx)}</p></blockquote>`;
    case "list": {
      const tag = node.listType === "number" || node.tag === "ol" ? "ol" : "ul";
      // The editor stores a nested list as an item of its own that holds only the list: hang it on the item before.
      const items: string[] = [];
      for (const item of node.children ?? []) {
        const only = item.children?.length === 1 ? item.children[0] : undefined;
        if (only?.type === "list" && items.length > 0) items[items.length - 1] += render(only, ctx);
        else items.push(kids(item, ctx));
      }
      return `<${tag}>${items.map((i) => `<li>${i}</li>`).join("")}</${tag}>`;
    }
    case "listitem":
      return `<li>${kids(node, ctx)}</li>`;
    case "table": {
      const rows = (node.children ?? []).filter((r) => r.type === "tablerow");
      const row = (r: RichNode) => `<tr>${kids(r, ctx)}</tr>`;
      // Leading rows made only of header cells form the table head.
      const isHead = (r: RichNode) =>
        (r.children ?? []).length > 0 && (r.children ?? []).every((c) => ((c.headerState ?? 0) & 1) === 1);
      let split = 0;
      while (split < rows.length - 1 && rows.slice(split, split + 1).every(isHead)) split++;
      const head = split ? `<thead>${rows.slice(0, split).map(row).join("")}</thead>` : "";
      // The wrapper scrolls sideways on narrow screens; tabindex lets keyboard users scroll it.
      return `<div class="table-wrap" tabindex="0"><table>${head}<tbody>${rows.slice(split).map(row).join("")}</tbody></table></div>`;
    }
    case "tablerow":
      return `<tr>${kids(node, ctx)}</tr>`;
    case "tablecell": {
      const header = node.headerState ?? 0;
      const tag = header ? "th" : "td";
      const scope = header & 1 ? ' scope="col"' : header & 2 ? ' scope="row"' : "";
      // A cell with one paragraph needs no <p>: its alignment moves to the cell.
      const blocks = (node.children ?? []).filter((c) => !(c.type === "paragraph" && !c.children?.length));
      const first = blocks[0];
      const only = blocks.length === 1 && first?.type === "paragraph" ? first : null;
      const inner = only ? kids(only, ctx) : blocks.map((c) => render(c, ctx)).join("");
      return `<${tag}${scope}${span("colspan", node.colSpan)}${span("rowspan", node.rowSpan)}${only ? layout(only) : ""}>${inner}</${tag}>`;
    }
    case "upload":
      return ctx.upload && typeof node.relationTo === "string" ? ctx.upload(node.relationTo, node.value) : "";
    case "horizontalrule":
      return "<hr>";
    case "link":
    case "autolink": {
      const url = safeUrl(node.fields?.url);
      if (!url) return kids(node, ctx);
      const external = /^https?:/i.test(url);
      return `<a href="${esc(url)}"${external ? ' rel="noopener noreferrer"' : ""}>${kids(node, ctx)}</a>`;
    }
    default:
      return kids(node, ctx);
  }
}

export function richTextToHtml(value: unknown, upload?: UploadRenderer): string {
  const root = (value as { root?: RichNode } | null | undefined)?.root;
  return root ? kids(root, { upload }) : "";
}
