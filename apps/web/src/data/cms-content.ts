import { cmsContent, splitEvents, type SitePage } from "../lib/cms";
import type { Locale } from "../lib/i18n";
import type { RouteId } from "../lib/routes";

const content = await cmsContent();

/** True when the build is connected to the CMS. */
export const fromCms = content !== null;

// "Upcoming" is decided when the site is built, so the site is rebuilt at least nightly (docs/cms.md).
export const events = splitEvents(content?.events ?? [], new Date());
/** Videos published in the CMS (newest first). Empty without the CMS or before any video is published there. */
export const cmsVideos = content?.videos ?? [];
/** Every published event, for the events' own pages. */
export const allEvents = content?.events ?? [];

export interface PageContent {
  notApplicable: boolean;
  updated: string;
  intro: string;
  bodyHtml: string;
}

/** The editor-written content of a fixed page in one language, if there is any. */
export function pageContent(route: RouteId, locale: Locale): PageContent | null {
  const page: SitePage | undefined = content?.pages.get(route);
  if (!page) return null;
  const text = page.text[locale];
  if (!text && !page.notApplicable) return null;
  return {
    notApplicable: page.notApplicable,
    updated: page.updated,
    intro: text?.intro ?? "",
    bodyHtml: text?.bodyHtml ?? "",
  };
}
