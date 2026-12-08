import type { SiteEvent } from "./cms";
import type { Locale } from "./i18n";

const TZ = "Europe/Vilnius";
const tag = (locale: Locale) => (locale === "lt" ? "lt-LT" : "en-GB");

/** "3 December 2026, 10:00–12:00" on one day; both dates when the event spans several. */
export function eventWhen(e: Pick<SiteEvent, "startsAt" | "endsAt">, locale: Locale): string {
  const day = new Intl.DateTimeFormat(tag(locale), { dateStyle: "long", timeZone: TZ });
  const time = new Intl.DateTimeFormat(tag(locale), { timeStyle: "short", timeZone: TZ });
  const start = new Date(e.startsAt);
  // A start at midnight with no end means "that day, time not given" (events brought from the old site).
  if (!e.endsAt)
    return time.format(start) === "00:00" ? day.format(start) : `${day.format(start)}, ${time.format(start)}`;
  const end = new Date(e.endsAt);
  return day.format(start) === day.format(end)
    ? `${day.format(start)}, ${time.format(start)}–${time.format(end)}`
    : `${day.format(start)} – ${day.format(end)}`;
}

/** The year an event starts in, by the Lithuanian calendar. */
export const eventYear = (e: Pick<SiteEvent, "startsAt">): string =>
  new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: TZ }).format(new Date(e.startsAt));

/**
 * The path of an event's own page, without the "/en" prefix (as in routes.ts), or null when the event
 * has no text in that language.
 */
export function eventPath(e: SiteEvent, locale: Locale): string | null {
  const text = e.text[locale];
  if (!text) return null;
  return locale === "lt" ? `/renginiai/${text.slug}/` : `/events/${text.slug}/`;
}

/** Past events grouped by year, newest year first; the order inside a year is kept. */
export function byYear<T extends Pick<SiteEvent, "startsAt">>(events: T[]): { year: string; events: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const e of events) groups.set(eventYear(e), [...(groups.get(eventYear(e)) ?? []), e]);
  return [...groups]
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([year, list]) => ({ year, events: list }));
}
