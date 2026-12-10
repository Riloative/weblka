import { ROUTES } from "./routes.ts";

/**
 * Redirects from the old website's addresses (docs/redirects.md).
 * The list is `deploy/redirects.tsv`; this file checks it and turns it into the web server's lookup table,
 * `deploy/caddy/redirects.caddy`. Nothing here guesses an old address: every line comes from the old site's export.
 *
 * A line whose old address ends with "/*" is a folder of the old site's uploaded files: any file directly in that
 * folder (not in its sub-folders) leads to the new page. Files are redirected by folder and never one by one,
 * because a file's own name can hold a person's name.
 */
export type Redirect = { from: string; to: string; line: number; folder?: true };
export type Problem = { line: number; message: string };

/** Addresses the new site owns. An old address must never shadow them. */
const OWN_PREFIXES = [
  "/_astro/",
  "/api/",
  "/pagefind/",
  "/cms-media/",
  "/cms-docs/",
  "/.well-known/",
  "/fonts/",
];

/** Where a redirect may lead when the target is not a page in the route table (pages and files that come from the CMS). */
/** Where the old site kept its uploaded files; only there may a whole folder be redirected. */
const FILE_FOLDERS = ["/uploads/"];

const CONTENT_PREFIXES = [
  "/naujienos/",
  "/en/news/",
  "/renginiai/",
  "/en/events/",
  "/cms-docs/",
  "/cms-media/",
];

/** Every address in the route table, with the /en prefix for English. */
export function routePaths(): Set<string> {
  const all = new Set<string>();
  for (const r of Object.values(ROUTES)) {
    all.add(r.lt);
    if (r.en !== null) all.add("/en" + r.en);
  }
  return all;
}

/** "/Apie/" and "/apie" are the same old address: compare without the final slash. */
const key = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

function decode(path: string): string | null {
  try {
    return decodeURI(path);
  } catch {
    return null;
  }
}

/** Reads the list: one redirect per line, old address, a tab, new address. Empty lines and lines starting with # are skipped. */
export function parseRedirects(text: string): { redirects: Redirect[]; problems: Problem[] } {
  const redirects: Redirect[] = [];
  const problems: Problem[] = [];
  const seen = new Map<string, number>();
  const own = routePaths();
  const ownKeys = new Set([...own].map(key));

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    if (raw.trim() === "" || raw.trimStart().startsWith("#")) return;
    const cells = raw.split("\t").map((c) => c.trim());
    if (cells.length !== 2 || !cells[0] || !cells[1]) {
      problems.push({ line, message: "expected: old address, one tab, new address" });
      return;
    }
    const from = decode(cells[0]);
    const to = decode(cells[1]);
    const bad = (message: string) => problems.push({ line, message });
    if (from === null || to === null) return void bad("address is not valid percent-encoding");
    if (!from.startsWith("/") || from.startsWith("//")) return void bad("old address must start with one /");
    const folder = from.endsWith("/*");
    if (folder && !FILE_FOLDERS.some((p) => from.startsWith(p) && from.length > p.length + 1))
      return void bad(`a folder line must be inside ${FILE_FOLDERS.join(" or ")}`);
    // A folder's name may hold spaces (it is matched as a pattern, written between backticks).
    if (
      (folder ? /["`\\{}?#]|[\u0000-\u001f]/ : /[\s"\\{}?#*]|[\u0000-\u001f]/).test(
        folder ? from.slice(0, -1) : from,
      )
    )
      return void bad(
        "old address has a character that cannot be matched (space, quote, \\, {, }, ?, # or *)",
      );
    if (from === "/") return void bad("the home page cannot be redirected");
    if (ownKeys.has(key(from))) return void bad(`${from} is a page of the new site`);
    if (OWN_PREFIXES.some((p) => from.startsWith(p)))
      return void bad(`${from} is inside a folder the new site uses`);
    if (!to.startsWith("/") || to.startsWith("//"))
      return void bad("new address must be on this site and start with one /");
    if (/[\s"\\{}]|[\u0000-\u001f]/.test(to)) return void bad("new address has a forbidden character");
    const toPath = to.split(/[?#]/)[0] ?? to;
    if (!own.has(toPath) && !CONTENT_PREFIXES.some((p) => toPath.startsWith(p)))
      return void bad(`${toPath} is not a page in the route table, a news story, an event or a CMS file`);
    const first = seen.get(key(from));
    if (first !== undefined) return void bad(`${from} is already redirected on line ${first}`);
    seen.set(key(from), line);
    redirects.push(folder ? { from, to, line, folder } : { from, to, line });
  });

  // A redirect must land at once: no hop through a second redirect.
  for (const r of redirects) {
    const hop = seen.get(key(r.to.split(/[?#]/)[0] ?? r.to));
    if (hop !== undefined)
      problems.push({ line: r.line, message: `${r.to} is itself redirected on line ${hop}` });
  }
  return { redirects, problems };
}

/** An old address is matched with and without its final slash, unless it names a file ("/x/report.pdf"). */
function variants(from: string): string[] {
  const bare = key(from);
  const last = bare.slice(bare.lastIndexOf("/") + 1);
  if (!from.endsWith("/") && /\.[A-Za-z0-9]{2,5}$/.test(last)) return [from];
  return [bare, bare + "/"];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The web server's lookup table. Imported by deploy/caddy/web.Caddyfile. */
export function renderCaddy(redirects: Redirect[]): string {
  const rows = redirects
    .filter((r) => !r.folder)
    .flatMap((r) => variants(r.from).map((from) => `\t"${from}" "${encodeURI(r.to)}"`))
    .sort();
  // Folders come after the exact addresses, as patterns: "~" starts one, and backticks keep it as written.
  const folders = redirects
    .filter((r) => r.folder)
    .map((r) => `\t\`~^${escapeRegExp(r.from.slice(0, -1))}[^/]+$\` "${encodeURI(r.to)}"`)
    .sort();
  return [
    "# Generated from deploy/redirects.tsv by `pnpm redirects`. Do not edit by hand.",
    `# ${redirects.length} old ${redirects.length === 1 ? "address" : "addresses"}.`,
    "map {path} {moved_to} {",
    ...rows,
    ...folders,
    '\tdefault ""',
    "}",
    "",
  ].join("\n");
}
