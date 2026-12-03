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
  format?: number | string;
  listType?: string;
  fields?: { url?: string; newTab?: boolean };
  children?: RichNode[];
}

const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// Lexical text format bit flags.
const FORMATS: [number, string][] = [
  [1, "strong"],
  [2, "em"],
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

function text(node: RichNode): string {
  let out = esc(node.text ?? "");
  const format = typeof node.format === "number" ? node.format : 0;
  for (const [bit, tag] of FORMATS) if (format & bit) out = `<${tag}>${out}</${tag}>`;
  return out;
}

const kids = (node: RichNode): string => (node.children ?? []).map(render).join("");

function render(node: RichNode): string {
  switch (node.type) {
    case "text":
      return text(node);
    case "linebreak":
      return "<br>";
    case "paragraph": {
      const inner = kids(node);
      return inner.trim() === "" ? "" : `<p>${inner}</p>`;
    }
    case "heading": {
      // The page already has its h1 (the title); body headings start at h2 and stop at h4.
      const level = Math.min(4, Math.max(2, Number(/^h([1-6])$/.exec(node.tag ?? "")?.[1] ?? 2)));
      return `<h${level}>${kids(node)}</h${level}>`;
    }
    case "quote":
      return `<blockquote><p>${kids(node)}</p></blockquote>`;
    case "list": {
      const tag = node.listType === "number" || node.tag === "ol" ? "ol" : "ul";
      return `<${tag}>${kids(node)}</${tag}>`;
    }
    case "listitem":
      return `<li>${kids(node)}</li>`;
    case "horizontalrule":
      return "<hr>";
    case "link":
    case "autolink": {
      const url = safeUrl(node.fields?.url);
      if (!url) return kids(node);
      const external = /^https?:/i.test(url);
      return `<a href="${esc(url)}"${external ? ' rel="noopener noreferrer"' : ""}>${kids(node)}</a>`;
    }
    default:
      return kids(node);
  }
}

export function richTextToHtml(value: unknown): string {
  const root = (value as { root?: RichNode } | null | undefined)?.root;
  return root ? kids(root) : "";
}
