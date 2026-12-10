import { describe, expect, it } from "vitest";
import { reviewsDue } from "../src/components/review";

describe("review reminders", () => {
  const now = new Date("2026-12-10T12:00:00.000Z");
  const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

  it("lists pages never reviewed, overdue or due within two weeks, the most urgent first", () => {
    const due = reviewsDue(
      [
        { id: 1, route: "about", reviewedAt: ago(10) },
        { id: 2, route: "instFaq", reviewedAt: ago(80) },
        { id: 3, route: "instLinks", reviewedAt: ago(120) },
        { id: 4, route: "instCareers", reviewedAt: null },
        { id: 5, route: "contacts", reviewedAt: ago(90) },
        { id: 6, route: "press", reviewedAt: ago(75) },
      ],
      now,
    );
    expect(due.map((d) => [d.id, d.days, d.overdue])).toEqual([
      [4, null, true],
      [3, 120, true],
      [5, 90, true],
      [2, 80, false],
    ]);
  });

  it("has nothing to say when every page was reviewed recently", () => {
    expect(reviewsDue([{ id: 1, route: "about", reviewedAt: ago(1) }], now)).toEqual([]);
  });
});
