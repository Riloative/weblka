import { describe, expect, it } from "vitest";
import type { SiteEvent } from "./cms";
import { byYear, eventPath, eventWhen, eventYear } from "./events";

const ev = (startsAt: string, endsAt: string | null = null, en = false): SiteEvent => ({
  id: "atviru-duru-diena",
  startsAt,
  endsAt,
  image: null,
  gallery: [],
  text: {
    lt: { title: "Atvirų durų diena", slug: "atviru-duru-diena", location: "", summary: "", bodyHtml: "" },
    en: en ? { title: "Open day", slug: "open-day", location: "", summary: "", bodyHtml: "" } : null,
  },
});

describe("events", () => {
  it("writes the time of an event the way a person would", () => {
    expect(eventWhen(ev("2026-12-03T08:00:00Z", "2026-12-03T10:00:00Z"), "en")).toBe(
      "3 December 2026, 10:00–12:00",
    );
    expect(eventWhen(ev("2026-12-03T08:00:00Z"), "en")).toBe("3 December 2026, 10:00");
    expect(eventWhen(ev("2026-12-03T08:00:00Z", "2026-12-05T10:00:00Z"), "en")).toBe(
      "3 December 2026 – 5 December 2026",
    );
    // Midnight in Vilnius with no end: the day only.
    expect(eventWhen(ev("2026-12-02T22:00:00Z"), "en")).toBe("3 December 2026");
  });

  it("uses the Lithuanian calendar year", () => {
    expect(eventYear(ev("2026-12-31T22:30:00Z"))).toBe("2027");
  });

  it("gives each event its own address per language", () => {
    expect(eventPath(ev("2026-12-03T08:00:00Z"), "lt")).toBe("/renginiai/atviru-duru-diena/");
    expect(eventPath(ev("2026-12-03T08:00:00Z"), "en")).toBeNull();
    expect(eventPath(ev("2026-12-03T08:00:00Z", null, true), "en")).toBe("/events/open-day/");
  });

  it("groups past events by year, newest first", () => {
    const groups = byYear([
      ev("2026-05-01T08:00:00Z"),
      ev("2025-09-01T08:00:00Z"),
      ev("2026-01-10T08:00:00Z"),
    ]);
    expect(groups.map((g) => [g.year, g.events.length])).toEqual([
      ["2026", 2],
      ["2025", 1],
    ]);
  });
});
