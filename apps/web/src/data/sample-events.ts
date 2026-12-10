import type { SiteEvent, SiteImage } from "../lib/cms";

/**
 * SAMPLE events, used only while the build is not connected to the CMS, so that the events page and an event's
 * own page are built and tested. Nothing here is a real event; the pages are marked `noindex`.
 */
const DAY = 86_400_000;
const body = {
  lt: "<p>Tai pavyzdinis tekstas. Jis rodo, kaip atrodys renginio aprašymas: pastraipos, eilutės ilgis ir tarpai.</p><p>Tikri renginiai bus įkelti iš turinio valdymo sistemos.</p>",
  en: "<p>This is sample text. It shows how an event's description will look: paragraphs, line length and spacing.</p><p>Real events will come from the content management system.</p>",
};
const tiles: SiteImage[] = [2, 3, 4].map((n) => ({
  src: `/sample/pavyzdys-${n}.webp`,
  srcset: `/sample/pavyzdys-${n}.webp 1200w`,
  width: 1200,
  height: 900,
  alt: { lt: `Pavyzdinė nuotrauka ${n}`, en: `Sample photo ${n}` },
  credit: null,
}));

const sample = (
  n: number,
  startsAt: string,
  opts: { en?: boolean; days?: number; gallery?: boolean } = {},
) => {
  const lt = {
    title: `Pavyzdinis renginys ${n}`,
    slug: `pavyzdinis-renginys-${n}`,
    location: n % 2 ? "Pavyzdinė vieta" : "",
    summary: "Pavyzdinė renginio santrauka: vienas ar du sakiniai.",
    bodyHtml: body.lt,
  };
  const event: SiteEvent = {
    id: lt.slug,
    startsAt,
    endsAt: opts.days ? new Date(new Date(startsAt).getTime() + opts.days * DAY).toISOString() : null,
    image: null,
    gallery: opts.gallery ? tiles : [],
    text: {
      lt,
      en: opts.en
        ? {
            title: `Sample event ${n}`,
            slug: `sample-event-${n}`,
            location: n % 2 ? "Sample venue" : "",
            summary: "A sample event summary: one or two sentences.",
            bodyHtml: body.en,
          }
        : null,
    },
  };
  return event;
};

/** One upcoming event (always a month ahead of the build) and past ones across two years. */
export function sampleEvents(now: Date): SiteEvent[] {
  const ahead = new Date(now.getTime() + 30 * DAY);
  ahead.setUTCHours(8, 0, 0, 0);
  return [
    sample(1, ahead.toISOString(), { en: true, gallery: true }),
    sample(2, "2026-05-14T07:00:00.000Z", { days: 2 }),
    sample(3, "2026-03-02T22:00:00.000Z", { en: true }),
    sample(4, "2026-01-20T10:00:00.000Z"),
    sample(5, "2025-10-09T06:30:00.000Z", { gallery: true }),
    sample(6, "2025-04-03T21:00:00.000Z"),
  ];
}
