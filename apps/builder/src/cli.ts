/**
 * Operator commands, run inside the builder container:
 *   node dist/cli.js list                 releases, newest last; the live one is marked
 *   node dist/cli.js rollback [release]   switch to the previous release, or to the one named
 *   node dist/cli.js status               is publishing working? Exit code 1 when it is not (for monitoring)
 */
import { activate, currentRelease, listReleases } from "./releases.js";
import { assess, type Health } from "./status.js";

const root = process.env.BUILDER_SITE_ROOT ?? "/srv/site";
const [command, arg] = process.argv.slice(2);
const all = listReleases(root);
const live = currentRelease(root);

if (command === "list") {
  for (const id of all) console.log(id === live ? `${id}  (live)` : id);
} else if (command === "rollback") {
  const target = arg ?? all.filter((id) => live !== null && id < live).at(-1);
  if (!target) {
    console.error("There is no earlier release to go back to.");
    process.exit(1);
  }
  activate(root, target);
  console.log(`Live release is now ${target}. The next successful build will replace it.`);
} else if (command === "status") {
  const port = process.env.BUILDER_PORT ?? "8788";
  const maxAge = Number(process.env.BUILDER_MAX_AGE_HOURS ?? "26");
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(5000) });
    const { ok, lines } = assess((await res.json()) as Health, new Date(), maxAge);
    for (const line of lines) console.log(line);
    process.exit(ok ? 0 : 1);
  } catch {
    console.log("PROBLEM: the builder does not answer");
    process.exit(1);
  }
} else {
  console.error("Usage: cli.js list | rollback [release] | status");
  process.exit(2);
}
