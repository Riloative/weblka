import type { BuildResult } from "./queue.js";

/** What GET /health answers. */
export interface Health {
  live: string | null;
  busy: boolean;
  last: BuildResult | null;
}

/** When a release was built, from its name (20261203T101500Z). */
export function releaseTime(id: string): Date | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(id);
  if (!m) return null;
  const t = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`);
  return Number.isNaN(t.getTime()) ? null : t;
}

/**
 * Is publishing working? Used by monitoring (`cli.js status`, docs/monitoring.md).
 * The site is rebuilt every night, so a live release older than a day and a bit means builds have stopped.
 */
export function assess(health: Health, now: Date, maxAgeHours: number): { ok: boolean; lines: string[] } {
  const problems: string[] = [];
  const notes: string[] = [];
  if (!health.live) problems.push("PROBLEM: no release is live");
  else {
    const built = releaseTime(health.live);
    const hours = built ? (now.getTime() - built.getTime()) / 3_600_000 : Infinity;
    if (hours > maxAgeHours)
      problems.push(
        `PROBLEM: the live release ${health.live} is ${Math.floor(hours)} hours old (the nightly build should replace it)`,
      );
    else notes.push(`ok: live release ${health.live}`);
  }
  if (health.last && !health.last.ok) {
    problems.push(
      `PROBLEM: the last build (${health.last.reason}, ${health.last.finishedAt}) was not published`,
    );
    for (const p of health.last.problems) problems.push(`  ${p}`);
  } else if (health.last)
    notes.push(`ok: last build (${health.last.reason}) published ${health.last.release ?? ""}`.trim());
  return { ok: problems.length === 0, lines: [...problems, ...notes] };
}
