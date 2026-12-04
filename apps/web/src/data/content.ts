import type { Locale } from "../lib/i18n";
import { ROUTES, type RouteId } from "../lib/routes";

/**
 * Text pages kept in the repository: one JSON file per page in `src/content/pages/`, named after its route.
 *
 * Most of it was adapted from the previous lka.lt (docs/migration.md): restructured for this site, facts unchanged.
 * It is institutional text only. Named people and their contact details are left out until LKA supplies the
 * non-publication list (O17); pictures and documents are not brought over yet.
 * Text that editors write in the CMS for the same page replaces it.
 */
export type Inline =
  | string
  | {
      s: string;
      b?: true;
      i?: true;
      /** A page of this site. */
      r?: RouteId;
      /** An outside address, or mailto: / tel:. */
      a?: string;
    };

export type Block =
  | { t: "h"; level: 2 | 3; c: string }
  | { t: "p"; c: Inline[] }
  | { t: "list"; ordered?: true; items: Inline[][] }
  /** `head`: the first row holds column headings. */
  | { t: "table"; caption: string; head?: true; rows: Inline[][][] }
  /** Questions and answers, or any set of fold-out sections. */
  | { t: "faq"; items: { q: string; a: Block[] }[] }
  /** Something the previous site had that is not brought over yet, or a fact LKA must confirm. */
  | { t: "gap"; c: string };

export interface ContentDoc {
  /** One or two sentences under the title. */
  intro?: string;
  blocks: Block[];
}

export interface ContentPage {
  route: RouteId;
  /** Addresses on the previous site that this page replaces (used for the redirect list). */
  sources: string[];
  lt: ContentDoc;
  en?: ContentDoc;
}

const files = import.meta.glob<ContentPage>("../content/pages/*.json", { eager: true, import: "default" });

export const CONTENT_PAGES: ContentPage[] = Object.values(files);

const byRoute = new Map<RouteId, ContentPage>(CONTENT_PAGES.map((p) => [p.route, p]));

export function contentFor(route: RouteId, locale: Locale): ContentDoc | null {
  return byRoute.get(route)?.[locale] ?? null;
}

/** Every problem in the content files, as readable messages. Run by a unit test. */
export function contentProblems(
  pages: ContentPage[] = CONTENT_PAGES,
  names: string[] = Object.keys(files),
): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  pages.forEach((page, index) => {
    const where = names[index] ?? page.route;
    if (!(page.route in ROUTES)) problems.push(`${where}: unknown route "${page.route}"`);
    if (seen.has(page.route)) problems.push(`${where}: a second file for route "${page.route}"`);
    seen.add(page.route);
    if (page.en && ROUTES[page.route]?.en === null)
      problems.push(`${where}: English text for a page with no English address`);
    for (const source of page.sources)
      if (!/^\/[^\s]*$/.test(source)) problems.push(`${where}: source "${source}" is not a path`);
    for (const [lang, doc] of [
      ["lt", page.lt],
      ["en", page.en],
    ] as const) {
      if (!doc) continue;
      const check = (blocks: Block[], depth: number) => {
        if (blocks.length === 0 && depth === 0) problems.push(`${where} (${lang}): no text`);
        for (const block of blocks) {
          const inlines: Inline[] =
            block.t === "p"
              ? block.c
              : block.t === "list"
                ? block.items.flat()
                : block.t === "table"
                  ? block.rows.flat(2)
                  : [];
          for (const inline of inlines) {
            if (typeof inline === "string") continue;
            if (inline.r && !(inline.r in ROUTES))
              problems.push(`${where} (${lang}): link to unknown route "${inline.r}"`);
            if (inline.a && !/^(https:\/\/|mailto:|tel:\+?[\d ]+$)/.test(inline.a))
              problems.push(`${where} (${lang}): address "${inline.a}" is not https, mailto or tel`);
            // The previous site goes away at launch: nothing may point at it.
            if (inline.a && /^https:\/\/(www\.)?lka\.lt\b/.test(inline.a))
              problems.push(`${where} (${lang}): link to the previous site "${inline.a}"`);
            if (inline.a && inline.r)
              problems.push(`${where} (${lang}): a link with both a route and an address`);
          }
          if (block.t === "table" && !block.caption.trim())
            problems.push(`${where} (${lang}): a table without a caption`);
          if (block.t === "table" && new Set(block.rows.map((r) => r.length)).size > 1)
            problems.push(`${where} (${lang}): table "${block.caption}" has rows of different lengths`);
          if (block.t === "faq") {
            if (depth > 0) problems.push(`${where} (${lang}): fold-out sections inside fold-out sections`);
            for (const item of block.items) check(item.a, depth + 1);
          }
          if (block.t === "h" && depth > 0)
            problems.push(`${where} (${lang}): a heading inside a fold-out section`);
        }
      };
      check(doc.blocks, 0);
    }
  });
  return problems;
}
