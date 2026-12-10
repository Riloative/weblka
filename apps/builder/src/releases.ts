import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  renameSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import path from "node:path";

/**
 * The published site lives in <root>/releases/<id>/ and <root>/current is a symbolic link to one of them.
 * The web server serves <root>/current, so switching the link switches the whole site at once.
 */
export const releasesDir = (root: string) => path.join(root, "releases");

/** Sortable and unique: 20261203T101500Z. */
export function releaseId(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
}

export function listReleases(root: string): string[] {
  const dir = releasesDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d{8}T\d{6}Z$/.test(d.name))
    .map((d) => d.name)
    .sort();
}

export function currentRelease(root: string): string | null {
  try {
    return path.basename(readlinkSync(path.join(root, "current")));
  } catch {
    return null;
  }
}

/** Point `current` at a release. The rename replaces the old link in one step, so no visitor sees a half-switched site. */
export function activate(root: string, id: string): void {
  if (!listReleases(root).includes(id)) throw new Error(`No such release: ${id}`);
  const tmp = path.join(root, "current.next");
  rmSync(tmp, { force: true });
  // Relative target, so the link also works where the directory is mounted at another path (the web server).
  symlinkSync(path.join("releases", id), tmp);
  renameSync(tmp, path.join(root, "current"));
}

/** Delete old releases, keeping the newest `keep` and always the live one. Returns what was removed. */
export function prune(root: string, keep: number): string[] {
  const live = currentRelease(root);
  const all = listReleases(root);
  const removed = all.slice(0, Math.max(0, all.length - keep)).filter((id) => id !== live);
  for (const id of removed) rmSync(path.join(releasesDir(root), id), { recursive: true, force: true });
  return removed;
}

/** Remove what a failed or interrupted build left behind. */
export function discard(root: string, id: string): void {
  if (currentRelease(root) === id) return;
  rmSync(path.join(releasesDir(root), id), { recursive: true, force: true });
}

export function prepare(root: string, id: string): string {
  const dir = path.join(releasesDir(root), id);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function countPages(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) n += countPages(path.join(dir, e.name));
    else if (e.name === "index.html") n += 1;
  }
  return n;
}

/**
 * Refuse to publish a build that is obviously broken. Returns the problems found; empty means it may go live.
 * This is a safety net, not a test suite: the full checks run in CI before the code is deployed.
 */
export function smokeCheck(dir: string, minPages: number): string[] {
  const problems: string[] = [];
  const read = (rel: string): string | null => {
    try {
      return readFileSync(path.join(dir, rel), "utf8");
    } catch {
      return null;
    }
  };
  const home = read("index.html");
  if (home === null) problems.push("the home page is missing");
  else {
    if (!/<html[^>]*\slang="lt"/.test(home)) problems.push("the home page is not marked as Lithuanian");
    if (!/<h1[\s>]/.test(home)) problems.push("the home page has no main heading");
  }
  const en = read("en/index.html");
  if (en === null) problems.push("the English home page is missing");
  else if (!/<html[^>]*\slang="en"/.test(en)) problems.push("the English home page is not marked as English");
  if (read("404.html") === null) problems.push("the error page is missing");
  if (read("sitemap-index.xml") === null) problems.push("the sitemap is missing");
  if (!existsSync(path.join(dir, "pagefind", "pagefind.js"))) problems.push("the search index is missing");
  if (home !== null) {
    const pages = countPages(dir);
    if (pages < minPages) problems.push(`only ${pages} pages were built, expected at least ${minPages}`);
  }
  return problems;
}
