import { describe, expect, it } from "vitest";
import { VIDEOS, videoProblems, videoUrl, videosByYear } from "./videos";

describe("video list", () => {
  it("has no broken entries", () => {
    expect(videoProblems()).toEqual([]);
    expect(VIDEOS.length).toBeGreaterThan(0);
  });

  it("reports a bad id, a repeat and a missing title", () => {
    const bad = [
      { id: "short", year: 2025, lt: "A" },
      { id: "abcdefghijk", year: 2025, lt: " " },
      { id: "abcdefghijk", year: 1999, lt: "B", en: "" },
    ];
    expect(videoProblems(bad)).toHaveLength(5);
  });

  it("groups by year, newest first, and links only to YouTube", () => {
    const years = videosByYear().map((g) => g.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(videoUrl({ id: "abcdefghijk" })).toBe("https://www.youtube.com/watch?v=abcdefghijk");
  });
});
