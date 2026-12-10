import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHandler } from "./app.js";
import { createBuild, type Run } from "./build.js";
import { loadConfig, type Config } from "./config.js";
import { BuildQueue, type BuildResult } from "./queue.js";
import { activate, currentRelease, listReleases, prepare, prune, smokeCheck } from "./releases.js";
import { msUntil } from "./schedule.js";
import { assess, releaseTime } from "./status.js";

const SECRET = "s".repeat(40);
let root: string;
let config: Config;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "builder-"));
  config = {
    ...loadConfig({ BUILDER_HOOK_SECRET: SECRET, BUILDER_MIN_PAGES: "2", BUILDER_REQUIRE_CMS: "0" }),
    siteRoot: root,
    repoDir: path.join(root, "repo"),
    debounceMs: 0,
  };
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** Stands in for astro + pagefind: writes a small but complete site into the release directory. */
function fakeSite(marker: string, opts: { broken?: boolean } = {}): Run {
  return async (cmd, args) => {
    if (path.basename(cmd) === "astro") {
      const out = args[2]!;
      mkdirSync(path.join(out, "en"), { recursive: true });
      if (!opts.broken)
        writeFileSync(path.join(out, "index.html"), `<html lang="lt"><h1>${marker}</h1></html>`);
      writeFileSync(path.join(out, "en", "index.html"), `<html lang="en"><h1>x</h1></html>`);
      writeFileSync(path.join(out, "404.html"), "x");
      writeFileSync(path.join(out, "sitemap-index.xml"), "x");
    } else {
      const out = args[1]!;
      mkdirSync(path.join(out, "pagefind"), { recursive: true });
      writeFileSync(path.join(out, "pagefind", "pagefind.js"), "x");
    }
  };
}
const clock = () => {
  let t = Date.UTC(2026, 11, 3, 10, 0, 0);
  return () => new Date((t += 1000));
};
const live = () => readFileSync(path.join(root, "current", "index.html"), "utf8");

describe("build", () => {
  it("publishes a good build and switches the live site to it", async () => {
    const r = await createBuild(config, fakeSite("one"), clock())("test");
    expect(r.ok).toBe(true);
    expect(currentRelease(root)).toBe(r.release);
    expect(live()).toContain("one");
  });

  it("leaves the live site alone when the new build is broken", async () => {
    const now = clock();
    await createBuild(config, fakeSite("good"), now)("test");
    const r = await createBuild(config, fakeSite("bad", { broken: true }), now)("test");
    expect(r.ok).toBe(false);
    expect(r.problems).toContain("the home page is missing");
    expect(live()).toContain("good");
    expect(listReleases(root)).toHaveLength(1);
  });

  it("leaves the live site alone when the build command fails, and does not report details", async () => {
    const now = clock();
    await createBuild(config, fakeSite("good"), now)("test");
    const failing: Run = async () => {
      throw new Error("the build step failed");
    };
    const r = await createBuild(config, failing, now)("test");
    expect(r.ok).toBe(false);
    expect(live()).toContain("good");
    expect(listReleases(root)).toHaveLength(1);
  });

  it("keeps only the newest releases, and can go back to an earlier one", async () => {
    const now = clock();
    const cfg = { ...config, keepReleases: 3 };
    for (const m of ["a", "b", "c", "d", "e"]) await createBuild(cfg, fakeSite(m), now)("test");
    const all = listReleases(root);
    expect(all).toHaveLength(3);
    expect(live()).toContain("e");
    activate(root, all[1]!);
    expect(live()).toContain("d");
    // Pruning never deletes the live release, even when it is old.
    activate(root, all[0]!);
    prepare(root, "20270101T000000Z");
    prepare(root, "20270101T000001Z");
    prepare(root, "20270101T000002Z");
    prune(root, 2);
    expect(listReleases(root)).toContain(all[0]);
    expect(live()).toContain("c");
  });

  it("refuses to publish sample content when the CMS is required but not configured", async () => {
    const r = await createBuild({ ...config, requireCms: true }, fakeSite("sample"), clock())("test");
    expect(r.ok).toBe(false);
    expect(currentRelease(root)).toBeNull();
    expect(listReleases(root)).toHaveLength(0);
  });

  it("refuses to activate a release that does not exist", () => {
    expect(() => activate(root, "../../etc")).toThrow();
  });

  it("smoke check counts pages", async () => {
    await createBuild(config, fakeSite("x"), clock())("test");
    expect(smokeCheck(path.join(root, "current"), 2)).toEqual([]);
    expect(smokeCheck(path.join(root, "current"), 50)[0]).toMatch(/only 2 pages/);
  });
});

describe("queue", () => {
  it("merges requests that arrive during a build into one follow-up build", async () => {
    let builds = 0;
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const q = new BuildQueue(async (reason): Promise<BuildResult> => {
      builds += 1;
      if (builds === 1) await gate;
      return { ok: true, release: "r", reason, startedAt: "", finishedAt: "", problems: [] };
    }, 0);
    q.request("1");
    await new Promise((r) => setTimeout(r, 20));
    for (let i = 0; i < 10; i++) q.request("more");
    release();
    await q.idle();
    expect(builds).toBe(2);
  });

  it("survives a build that throws", async () => {
    const q = new BuildQueue(async () => {
      throw new Error("boom");
    }, 0);
    q.request("x");
    await q.idle();
    expect(q.last?.ok).toBe(false);
  });
});

describe("hook", () => {
  async function withServer<T>(fn: (base: string, q: BuildQueue) => Promise<T>): Promise<T> {
    const q = new BuildQueue(createBuild(config, fakeSite("hooked"), clock()), 0);
    const server = createServer(createHandler({ queue: q, hookSecret: SECRET, siteRoot: root }));
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    try {
      return await fn(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, q);
    } finally {
      await q.idle();
      server.close();
    }
  }

  it("rejects a missing or wrong secret and builds nothing", () =>
    withServer(async (base, q) => {
      expect((await fetch(`${base}/hook`, { method: "POST" })).status).toBe(401);
      const wrong = await fetch(`${base}/hook`, {
        method: "POST",
        headers: { Authorization: "Bearer nope" },
      });
      expect(wrong.status).toBe(401);
      expect((await fetch(`${base}/hook`)).status).toBe(405);
      expect(q.busy).toBe(false);
      expect((await fetch(`${base}/health`)).status).toBe(503);
    }));

  it("builds and publishes on a valid request", () =>
    withServer(async (base, q) => {
      const res = await fetch(`${base}/hook`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SECRET}` },
        body: JSON.stringify({ reason: "ignored" }),
      });
      expect(res.status).toBe(202);
      await q.idle();
      const health = await fetch(`${base}/health`);
      expect(health.status).toBe(200);
      const body = (await health.json()) as { live: string; last: BuildResult };
      expect(body.live).toBe(body.last.release);
      expect(JSON.stringify(body)).not.toContain(SECRET);
      expect(live()).toContain("hooked");
    }));
});

describe("settings", () => {
  it("needs a long hook secret and does not echo it", () => {
    expect(() => loadConfig({ BUILDER_HOOK_SECRET: "short-secret" })).toThrow(/BUILDER_HOOK_SECRET/);
    try {
      loadConfig({ BUILDER_HOOK_SECRET: "short-secret" });
    } catch (e) {
      expect(String(e)).not.toContain("short-secret");
    }
  });

  it("finds the next nightly run on the Vilnius clock", () => {
    // 21:00 UTC on 3 December is 23:00 in Vilnius: 00:05 is 65 minutes away.
    expect(msUntil("00:05", "Europe/Vilnius", new Date("2026-12-03T21:00:00Z"))).toBe(65 * 60_000);
    // Exactly at the time: the next run is tomorrow, not now.
    expect(msUntil("00:05", "Europe/Vilnius", new Date("2026-12-03T22:05:00Z"))).toBe(24 * 3600_000);
  });
});

describe("status for monitoring", () => {
  const now = new Date("2026-12-03T12:00:00Z");
  const result = { reason: "nightly", startedAt: "", finishedAt: "2026-12-03T00:06:00Z", problems: [] };

  it("is fine with a fresh release and a published last build", () => {
    const s = assess(
      { live: "20261203T000500Z", busy: false, last: { ...result, ok: true, release: "20261203T000500Z" } },
      now,
      26,
    );
    expect(s.ok).toBe(true);
    expect(s.lines[0]).toBe("ok: live release 20261203T000500Z");
  });

  it("is fine right after a restart, when no build has run yet", () => {
    expect(assess({ live: "20261203T000500Z", busy: false, last: null }, now, 26).ok).toBe(true);
  });

  it("reports a missing release, a stale release and a failed build", () => {
    expect(assess({ live: null, busy: true, last: null }, now, 26).lines).toEqual([
      "PROBLEM: no release is live",
    ]);
    const stale = assess({ live: "20261201T000500Z", busy: false, last: null }, now, 26);
    expect(stale.ok).toBe(false);
    expect(stale.lines[0]).toContain("59 hours old");
    const failed = assess(
      {
        live: "20261203T000500Z",
        busy: false,
        last: { ...result, ok: false, release: null, problems: ["only 3 pages were built"] },
      },
      now,
      26,
    );
    expect(failed.ok).toBe(false);
    expect(failed.lines).toContain("  only 3 pages were built");
  });

  it("reads the build time from a release name", () => {
    expect(releaseTime("20261203T101500Z")?.toISOString()).toBe("2026-12-03T10:15:00.000Z");
    expect(releaseTime("nonsense")).toBeNull();
  });
});
