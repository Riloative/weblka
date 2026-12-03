/**
 * Operator commands, run inside the builder container:
 *   node dist/cli.js list                 releases, newest last; the live one is marked
 *   node dist/cli.js rollback [release]   switch to the previous release, or to the one named
 */
import { activate, currentRelease, listReleases } from "./releases.js";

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
} else {
  console.error("Usage: cli.js list | rollback [release]");
  process.exit(2);
}
