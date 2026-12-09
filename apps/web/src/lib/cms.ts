import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { esc, richTextToHtml, type UploadRenderer } from "./richtext";

/**
 * Reads published content from the CMS while the site is being built.
 *
 * The CMS is internal: the build signs in with an API key that can read published content and nothing else.
 * Set CMS_URL and CMS_API_KEY in the build environment. Without them the site builds with sample content.
 * Images and documents are copied into the static site, so the public site never talks to the CMS.
 */
const url = process.env.CMS_URL?.replace(/\/$/, "");
const key = process.env.CMS_API_KEY;

export const cmsEnabled = Boolean(url && key);

export type Lang = "lt" | "en";
type Localized<T> = Partial<Record<Lang, T | null>>;

// ---------- transport

async function request(pathname: string): Promise<Response> {
  const res = await fetch(`${url}${pathname}`, {
    headers: { Authorization: `users API-Key ${key}` },
    signal: AbortSignal.timeout(60_000),
  });
  // Fail the build: publishing a site with missing content would be worse than not publishing.
  if (!res.ok) throw new Error(`CMS answered ${res.status} for ${pathname.split("?")[0]}`);
  return res;
}

async function getAll<T>(collection: string, query = ""): Promise<T[]> {
  const docs: T[] = [];
  for (let page = 1; ; page++) {
    const res = await request(`/api/${collection}?locale=all&depth=1&limit=100&page=${page}${query}`);
    const data = (await res.json()) as { docs: T[]; hasNextPage: boolean };
    docs.push(...data.docs);
    if (!data.hasNextPage) return docs;
  }
}

// ---------- files

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const DIRS = { media: "cms-media", documents: "cms-docs" } as const;
type FileCollection = keyof typeof DIRS;

/** Files the pages refer to; copied from the CMS by `downloadFiles()`. */
const wanted = new Map<string, { collection: FileCollection; filename: string }>();

/** The public path a CMS file will have on the site, or null when its name is not one we accept. */
export function filePath(collection: FileCollection, filename: unknown): string | null {
  if (typeof filename !== "string" || !SAFE_NAME.test(filename)) return null;
  const publicPath = `/${DIRS[collection]}/${filename}`;
  wanted.set(publicPath, { collection, filename });
  return publicPath;
}

async function downloadFiles(): Promise<void> {
  // Start clean, so a file removed from the CMS does not stay on the site.
  for (const dir of Object.values(DIRS))
    rmSync(path.resolve(process.cwd(), "public", dir), { recursive: true, force: true });
  for (const [publicPath, { collection, filename }] of wanted) {
    const target = path.resolve(process.cwd(), "public", publicPath.slice(1));
    mkdirSync(path.dirname(target), { recursive: true });
    const res = await request(`/api/${collection}/file/${encodeURIComponent(filename)}`);
    writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  }
}

// ---------- images

interface CmsSize {
  filename?: string | null;
  width?: number | null;
  height?: number | null;
}
export interface CmsMedia {
  alt?: Localized<string> | string | null;
  credit?: string | null;
  filename?: string | null;
  width?: number | null;
  height?: number | null;
  sizes?: Record<string, CmsSize | undefined> | null;
}
export interface SiteImage {
  src: string;
  srcset: string;
  width: number;
  height: number;
  alt: Record<Lang, string>;
  credit: string | null;
}

/** An image as the site uses it: the largest file as fallback plus every width the CMS prepared. */
export function mapImage(media: unknown): SiteImage | null {
  if (typeof media !== "object" || media === null) return null;
  const m = media as CmsMedia;
  const variants = [
    ...Object.values(m.sizes ?? {}),
    { filename: m.filename, width: m.width, height: m.height },
  ]
    .map((v) => ({ src: filePath("media", v?.filename), width: v?.width ?? 0, height: v?.height ?? 0 }))
    .filter(
      (v): v is { src: string; width: number; height: number } =>
        v.src !== null && v.width > 0 && v.height > 0,
    )
    .sort((a, b) => a.width - b.width);
  const largest = variants.at(-1);
  if (!largest) return null;
  const alt =
    typeof m.alt === "string"
      ? { lt: m.alt, en: m.alt }
      : { lt: m.alt?.lt ?? "", en: m.alt?.en ?? m.alt?.lt ?? "" };
  const unique = variants.filter((v, i) => variants.findIndex((o) => o.width === v.width) === i);
  return {
    src: largest.src,
    srcset: unique.map((v) => `${v.src} ${v.width}w`).join(", "),
    width: largest.width,
    height: largest.height,
    alt,
    credit: m.credit ?? null,
  };
}

/** The extra pictures of a story or event, in the editor's order. */
export function mapGallery(value: unknown): SiteImage[] {
  return Array.isArray(value) ? value.map(mapImage).filter((i) => i !== null) : [];
}

const kb = (bytes: unknown) =>
  typeof bytes === "number" && bytes > 0
    ? bytes >= 1_048_576
      ? `${(bytes / 1_048_576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`
    : null;

/** Images and PDF documents an editor placed inside the text. */
const uploads =
  (lang: Lang): UploadRenderer =>
  (relationTo, value) => {
    if (relationTo === "media") {
      const img = mapImage(value);
      if (!img) return "";
      const caption = img.credit ? `<figcaption>${esc(img.credit)}</figcaption>` : "";
      return `<figure><img src="${esc(img.src)}" srcset="${esc(img.srcset)}" sizes="(min-width: 48rem) 44rem, 100vw" width="${img.width}" height="${img.height}" alt="${esc(img.alt[lang])}" loading="lazy" decoding="async">${caption}</figure>`;
    }
    if (relationTo === "documents") {
      const doc = value as {
        filename?: unknown;
        filesize?: unknown;
        title?: Localized<string> | string | null;
      } | null;
      const href = filePath("documents", doc?.filename);
      if (!href) return "";
      const title =
        typeof doc?.title === "string"
          ? doc.title
          : (doc?.title?.[lang] ?? doc?.title?.lt ?? String(doc?.filename));
      const size = kb(doc?.filesize);
      return `<p><a class="doc-link" href="${esc(href)}">${esc(title)} (PDF${size ? `, ${size}` : ""})</a></p>`;
    }
    return "";
  };

const html = (value: unknown, lang: Lang) => richTextToHtml(value, uploads(lang));

/** Calendar date in Lithuania for a timestamp, as YYYY-MM-DD. */
export function vilniusDate(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vilnius" }).format(new Date(iso));
}

// ---------- news

export interface CmsNews {
  id: number;
  title: Localized<string>;
  slug: Localized<string>;
  lead: Localized<string>;
  body?: Localized<unknown>;
  image?: unknown;
  gallery?: unknown;
  publishedAt: string;
  category: string;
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
  image: SiteImage | null;
  gallery: SiteImage[];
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
    bodyHtml: html(doc.body?.lt, "lt"),
    image: mapImage(doc.image),
    gallery: mapGallery(doc.gallery),
    en:
      title.en && slug.en && lead.en
        ? {
            slug: slug.en,
            title: title.en,
            lead: lead.en,
            category: cat.en,
            bodyHtml: html(doc.body?.en, "en"),
          }
        : null,
  };
}

// ---------- events

export interface CmsEvent {
  title: Localized<string>;
  slug: Localized<string>;
  startsAt: string;
  endsAt?: string | null;
  location?: Localized<string>;
  summary?: Localized<string>;
  body?: Localized<unknown>;
  image?: unknown;
  gallery?: unknown;
}
export interface SiteEvent {
  id: string;
  startsAt: string;
  endsAt: string | null;
  image: SiteImage | null;
  gallery: SiteImage[];
  /** `slug` is the last part of the event's own page address in that language. */
  text: Record<
    Lang,
    { title: string; slug: string; location: string; summary: string; bodyHtml: string } | null
  >;
}

export function mapEvent(doc: CmsEvent): SiteEvent | null {
  if (!doc.title.lt || !doc.slug.lt || !doc.startsAt) return null;
  const text = (lang: Lang) => {
    const title = doc.title[lang];
    return title
      ? {
          title,
          slug: doc.slug[lang] ?? doc.slug.lt ?? "",
          location: doc.location?.[lang] ?? "",
          summary: doc.summary?.[lang] ?? "",
          bodyHtml: html(doc.body?.[lang], lang),
        }
      : null;
  };
  return {
    id: doc.slug.lt,
    startsAt: doc.startsAt,
    endsAt: doc.endsAt ?? null,
    image: mapImage(doc.image),
    gallery: mapGallery(doc.gallery),
    text: { lt: text("lt"), en: text("en") },
  };
}

/** Splits events into upcoming (soonest first) and past (latest first) as of `now`. */
export function splitEvents(events: SiteEvent[], now: Date): { upcoming: SiteEvent[]; past: SiteEvent[] } {
  const end = (e: SiteEvent) => new Date(e.endsAt ?? e.startsAt).getTime();
  const start = (e: SiteEvent) => new Date(e.startsAt).getTime();
  return {
    upcoming: events.filter((e) => end(e) >= now.getTime()).sort((a, b) => start(a) - start(b)),
    past: events.filter((e) => end(e) < now.getTime()).sort((a, b) => start(b) - start(a)),
  };
}

// ---------- pages

export interface CmsPage {
  route: string;
  notApplicable?: boolean | null;
  intro?: Localized<string>;
  body?: Localized<unknown>;
  reviewedAt?: string | null;
  updatedAt: string;
}
export interface SitePage {
  notApplicable: boolean;
  /** When the content was last reviewed or, failing that, changed (Resolution 480 asks for this date). */
  updated: string;
  text: Record<Lang, { intro: string; bodyHtml: string } | null>;
}

export function mapPage(doc: CmsPage): SitePage {
  const text = (lang: Lang) => {
    const intro = doc.intro?.[lang] ?? "";
    const bodyHtml = html(doc.body?.[lang], lang);
    return intro || bodyHtml ? { intro, bodyHtml } : null;
  };
  return {
    notApplicable: doc.notApplicable === true,
    updated: vilniusDate(doc.reviewedAt ?? doc.updatedAt),
    text: { lt: text("lt"), en: text("en") },
  };
}

// ---------- videos

export interface CmsVideo {
  title: Localized<string>;
  youtube: string;
  year: number;
  createdAt: string;
}
export interface SiteVideo {
  /** The YouTube video id. */
  id: string;
  year: number;
  lt: string;
  en?: string;
}

/** Newest year first; within a year the most recently added first. Anything that is not a video id is dropped. */
export function mapVideos(docs: CmsVideo[]): SiteVideo[] {
  return docs
    .filter((d) => d.title.lt && /^[\w-]{11}$/.test(d.youtube) && Number.isInteger(d.year))
    .sort((a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt))
    .map((d) => ({
      id: d.youtube,
      year: d.year,
      lt: d.title.lt ?? "",
      ...(d.title.en && { en: d.title.en }),
    }));
}

// ---------- documents listed on pages

export interface CmsDocument {
  title?: Localized<string>;
  group?: Localized<string>;
  page?: string | null;
  listed?: boolean | null;
  filename?: string | null;
  filesize?: number | null;
  createdAt: string;
}
export interface SiteDocument {
  href: string;
  size: string | null;
  title: Record<Lang, string | null>;
  group: Record<Lang, string>;
}

/**
 * The documents each page lists, keyed by the page's Lithuanian address. Only documents someone with the right to
 * publish has ticked as listed. The most recently added comes first, so a new report appears at the top.
 */
export function mapPageDocuments(docs: CmsDocument[]): Map<string, SiteDocument[]> {
  const pages = new Map<string, SiteDocument[]>();
  for (const d of [...docs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (d.listed !== true || !d.page || !d.title?.lt) continue;
    const href = filePath("documents", d.filename);
    if (!href) continue;
    const list = pages.get(d.page) ?? [];
    list.push({
      href,
      size: kb(d.filesize),
      title: { lt: d.title.lt, en: d.title.en ?? null },
      group: { lt: d.group?.lt ?? "", en: d.group?.en ?? d.group?.lt ?? "" },
    });
    pages.set(d.page, list);
  }
  return pages;
}

export interface DocumentGroup {
  heading: string;
  docs: { href: string; title: string; size: string | null }[];
}

/** A page's documents in one language, under their subheadings. English shows only documents with an English title. */
export function documentGroups(docs: SiteDocument[], lang: Lang): DocumentGroup[] {
  const groups: DocumentGroup[] = [];
  for (const d of docs) {
    const title = d.title[lang];
    if (!title) continue;
    const heading = d.group[lang];
    let group = groups.find((g) => g.heading === heading);
    if (!group) groups.push((group = { heading, docs: [] }));
    group.docs.push({ href: d.href, title, size: d.size });
  }
  return groups;
}

// ---------- loading

export interface CmsContent {
  news: CmsNewsItem[];
  events: SiteEvent[];
  videos: SiteVideo[];
  pages: Map<string, SitePage>;
  documents: Map<string, SiteDocument[]>;
}

async function load(): Promise<CmsContent> {
  const [newsDocs, eventDocs, videoDocs, pageDocs, documentDocs] = await Promise.all([
    getAll<CmsNews>("news"),
    getAll<CmsEvent>("events"),
    getAll<CmsVideo>("videos"),
    getAll<CmsPage>("pages"),
    getAll<CmsDocument>("documents", "&where[listed][equals]=true"),
  ]);
  // Never publish a story dated in the future, and show the newest first.
  const today = vilniusDate(new Date().toISOString());
  const content: CmsContent = {
    news: newsDocs
      .map(mapNews)
      .filter((n) => n !== null)
      .filter((n) => n.date <= today)
      .sort((a, b) => b.date.localeCompare(a.date)),
    events: eventDocs.map(mapEvent).filter((e) => e !== null),
    videos: mapVideos(videoDocs),
    pages: new Map(pageDocs.map((p) => [p.route, mapPage(p)])),
    documents: mapPageDocuments(documentDocs),
  };
  await downloadFiles();
  return content;
}

let loading: Promise<CmsContent> | undefined;
/** Everything the site needs from the CMS, fetched once per build. `null` when the CMS is not configured. */
export function cmsContent(): Promise<CmsContent | null> {
  if (!cmsEnabled) return Promise.resolve(null);
  return (loading ??= load());
}
