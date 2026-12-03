import { richTextToHtml } from "./richtext";

/**
 * Reads published content from the CMS while the site is being built.
 *
 * The CMS is internal: the build signs in with an API key that can read published content and nothing else.
 * Set CMS_URL and CMS_API_KEY in the build environment. Without them the site builds with sample content.
 */
const url = process.env.CMS_URL?.replace(/\/$/, "");
const key = process.env.CMS_API_KEY;

export const cmsEnabled = Boolean(url && key);

type Localized<T> = Partial<Record<"lt" | "en", T | null>>;
export interface CmsNews {
  id: number;
  title: Localized<string>;
  slug: Localized<string>;
  lead: Localized<string>;
  body?: Localized<unknown>;
  publishedAt: string;
  category: string;
}

async function getAll<T>(collection: string): Promise<T[]> {
  const docs: T[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${url}/api/${collection}?locale=all&depth=1&limit=100&page=${page}`, {
      headers: { Authorization: `users API-Key ${key}` },
      signal: AbortSignal.timeout(30_000),
    });
    // Fail the build: publishing a site with missing content would be worse than not publishing.
    if (!res.ok) throw new Error(`CMS answered ${res.status} for ${collection}`);
    const data = (await res.json()) as { docs: T[]; hasNextPage: boolean };
    docs.push(...data.docs);
    if (!data.hasNextPage) return docs;
  }
}

/** Calendar date in Lithuania for a timestamp, as YYYY-MM-DD. */
export function vilniusDate(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vilnius" }).format(new Date(iso));
}

// The same names as in the CMS (apps/cms/src/collections/News.ts).
const CATEGORIES: Record<string, { lt: string; en: string }> = {
  studies: { lt: "Studijos", en: "Studies" },
  research: { lt: "Mokslas", en: "Research" },
  events: { lt: "Renginiai", en: "Events" },
  academy: { lt: "Akademija", en: "Academy" },
  sport: { lt: "Sportas", en: "Sport" },
  international: { lt: "Tarptautinis bendradarbiavimas", en: "International" },
};

export interface CmsNewsItem {
  slug: string;
  date: string;
  title: string;
  lead: string;
  category: string;
  bodyHtml: string;
  en: { slug: string; title: string; lead: string; category: string; bodyHtml: string } | null;
}

/** Shapes a CMS story for the site. English exists only when its headline, slug and introduction are filled in. */
export function mapNews(doc: CmsNews): CmsNewsItem | null {
  const { title, slug, lead } = doc;
  if (!title.lt || !slug.lt || !lead.lt) return null;
  const cat = CATEGORIES[doc.category] ?? { lt: doc.category, en: doc.category };
  return {
    slug: slug.lt,
    date: vilniusDate(doc.publishedAt),
    title: title.lt,
    lead: lead.lt,
    category: cat.lt,
    bodyHtml: richTextToHtml(doc.body?.lt),
    en:
      title.en && slug.en && lead.en
        ? {
            slug: slug.en,
            title: title.en,
            lead: lead.en,
            category: cat.en,
            bodyHtml: richTextToHtml(doc.body?.en),
          }
        : null,
  };
}

export async function fetchNews(): Promise<CmsNewsItem[]> {
  const items = (await getAll<CmsNews>("news")).map(mapNews).filter((n) => n !== null);
  // Never publish a story dated in the future, and show the newest first.
  const today = vilniusDate(new Date().toISOString());
  return items.filter((n) => n.date <= today).sort((a, b) => b.date.localeCompare(a.date));
}
