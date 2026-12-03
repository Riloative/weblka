import { spawn } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import type { Config } from "./config.js";
import type { BuildResult } from "./queue.js";
import { activate, discard, prepare, prune, releaseId, smokeCheck } from "./releases.js";

/** Runs a command to completion. Rejects on a non-zero exit or when it takes longer than `timeoutMs`. */
export type Run = (cmd: string, args: string[], cwd: string, timeoutMs: number) => Promise<void>;

export const runCommand: Run = (cmd, args, cwd, timeoutMs) =>
  new Promise((resolve, reject) => {
    // Output goes straight to the container log. The build prints page paths, never settings.
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"], env: process.env });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("the build took too long and was stopped"));
    }, timeoutMs);
    child.on("error", () => {
      clearTimeout(timer);
      reject(new Error("the build could not be started"));
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`the build step "${path.basename(cmd)} ${args[0] ?? ""}" failed`));
    });
  });

/**
 * One build: generate the site into a new release directory, check it, switch to it, tidy up.
 * If anything fails the live site is left exactly as it was.
 */
export function createBuild(config: Config, run: Run = runCommand, now: () => Date = () => new Date()) {
  return async (reason: string): Promise<BuildResult> => {
    const started = now();
    if (config.requireCms && !config.cmsConfigured) {
      const at = started.toISOString();
      return {
        ok: false,
        release: null,
        reason,
        startedAt: at,
        finishedAt: at,
        problems: ["the CMS address or access key is not set, so there is no real content to publish"],
      };
    }
    const id = releaseId(started);
    const web = path.join(config.repoDir, "apps", "web");
    // The site is generated next to the source (the build tool moves files and cannot do that across disks),
    // checked there, and only then copied to the releases volume.
    const work = path.join(web, ".release-work");
    const bin = (name: string) => path.join(web, "node_modules", ".bin", name);
    const result = (ok: boolean, problems: string[]): BuildResult => ({
      ok,
      release: ok ? id : null,
      reason,
      startedAt: started.toISOString(),
      finishedAt: now().toISOString(),
      problems,
    });
    try {
      rmSync(work, { recursive: true, force: true });
      await run(bin("astro"), ["build", "--outDir", work], web, config.buildTimeoutMs);
      await run(bin("pagefind"), ["--site", work], web, config.buildTimeoutMs);
    } catch (e) {
      return result(false, [e instanceof Error ? e.message : "the build failed"]);
    }
    const problems = smokeCheck(work, config.minPages);
    if (problems.length > 0) return result(false, problems);
    try {
      cpSync(work, prepare(config.siteRoot, id), { recursive: true });
    } catch {
      discard(config.siteRoot, id);
      return result(false, ["the new release could not be copied into place (is the disk full?)"]);
    }
    activate(config.siteRoot, id);
    prune(config.siteRoot, config.keepReleases);
    return result(true, []);
  };
}
