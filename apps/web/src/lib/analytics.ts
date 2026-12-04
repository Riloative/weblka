/**
 * Visitor statistics (docs/analytics.md): one small message per page view, sent to our own server.
 * No cookie, nothing stored in the browser, nothing from or to a third party.
 * This file decides exactly what leaves the browser; keep it as small as it is.
 */
export const STATS_ENDPOINT = "/api/stats";

export interface PageView {
  type: "event";
  payload: {
    website: string;
    hostname: string;
    language: string;
    screen: string;
    title: string;
    url: string;
    referrer: string;
  };
}

/** The statistics service names each site by an identifier of this shape. Anything else is treated as "not set". */
export function statsSiteId(value: string | undefined): string | null {
  const id = value?.trim().toLowerCase() ?? "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id) ? id : null;
}

/** The visitor's browser asks not to be tracked ("Do Not Track" or "Global Privacy Control"): send nothing. */
export function optedOut(nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean }): boolean {
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

/**
 * What is sent. Deliberately left out: the query string (it can hold search words or tokens from emailed links)
 * and everything about the page the visitor came from except the name of that website.
 */
export function pageView(
  website: string,
  page: { hostname: string; pathname: string; title: string; referrer: string },
  device: { language: string; width: number; height: number },
): PageView {
  let referrer = "";
  try {
    const from = new URL(page.referrer);
    if (from.hostname !== page.hostname && /^https?:$/.test(from.protocol))
      referrer = `${from.protocol}//${from.hostname}/`;
  } catch {
    // No referrer, or not an address.
  }
  return {
    type: "event",
    payload: {
      website,
      hostname: page.hostname,
      language: device.language,
      screen: `${device.width}x${device.height}`,
      title: page.title,
      url: page.pathname,
      referrer,
    },
  };
}
