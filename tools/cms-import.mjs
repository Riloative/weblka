/**
 * Loads the file made by tools/make-cms-import.py into the CMS, as drafts (docs/migration.md).
 * Also loads a video list (apps/web/src/content/videos.json: an array of { id, year, lt, en? }) into "videos".
 *
 *   CMS_IMPORT_KEY=<API key> node tools/cms-import.mjs <CMS address> <import file> [--dry-run]
 *
 * The key belongs to a CMS user with the role "author": such an account can create drafts and cannot publish.
 * Safe to run again: a story or event whose address part (slug) is already in the CMS is left alone, and so is
 * a video that is already there.
 * On the server use deploy/scripts/import-content.sh, which runs this inside the CMS container.
 * Needs Node 20+ and nothing else. The key is read from the environment so that it never appears in a command line.
 */
import { readFileSync } from "node:fs";

const [base, file, flag] = process.argv.slice(2);
const key = process.env.CMS_IMPORT_KEY ?? "";
if (!base || !file || !key) {
  console.error("Usage: CMS_IMPORT_KEY=<key> node cms-import.mjs <CMS address> <import file> [--dry-run]");
  process.exit(2);
}
const dryRun = flag === "--dry-run";
const parsed = JSON.parse(readFileSync(file, "utf8"));
// A bare array is a video list. It is loaded last-first, so that the CMS's "most recently added first" order
// shows the list in the order of the file.
const data = Array.isArray(parsed) ? { videos: [...parsed].reverse() } : parsed;
const headers = { Authorization: `users API-Key ${key}`, "Content-Type": "application/json" };

async function call(path, init) {
  const res = await fetch(base.replace(/\/+$/, "") + path, { ...init, headers });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Not JSON: an error page from something in front of the CMS.
  }
  if (!res.ok) {
    const why = json?.errors
      ?.map((e) => e.message + (e.data?.errors ? ": " + JSON.stringify(e.data.errors) : ""))
      .join("; ");
    throw new Error(`${res.status} ${why ?? text.slice(0, 200)}`);
  }
  return json;
}

/** The field that tells whether a record is already in the CMS, and the record's value for it. */
const identity = { news: ["slug", "slug"], events: ["slug", "slug"], videos: ["youtube", "id"] };
const exists = async (collection, item) => {
  const [field, from] = identity[collection];
  const where = `where[${field}][equals]=${encodeURIComponent(item[from])}`;
  return (await call(`/api/${collection}?locale=lt&draft=true&depth=0&limit=1&${where}`)).totalDocs > 0;
};

/** What the CMS stores for one record: the import file's own notes (source) are not sent. */
const fields = {
  news: ({ title, slug, publishedAt, category, lead, body }) => ({
    title,
    slug,
    publishedAt,
    category,
    lead,
    body,
  }),
  events: ({ title, slug, startsAt, summary, body }) => ({ title, slug, startsAt, summary, body }),
  videos: ({ id, year, lt }) => ({ title: lt, youtube: id, year }),
};

const me = await call("/api/users/me");
if (!me?.user) throw new Error("The key was not accepted");
console.log(
  `Signed in as a CMS user with the role "${me.user.role}".${dryRun ? " Dry run: nothing is written." : ""}`,
);

let failed = 0;
for (const collection of ["news", "events", "videos"]) {
  let created = 0;
  let skipped = 0;
  for (const item of data[collection] ?? []) {
    try {
      if (await exists(collection, item)) {
        skipped++;
        continue;
      }
      if (!dryRun) {
        const made = await call(`/api/${collection}?locale=lt&draft=true&depth=0`, {
          method: "POST",
          body: JSON.stringify({ ...fields[collection](item), _status: "draft" }),
        });
        // An English title goes in as the English version of the same record.
        if (collection === "videos" && item.en)
          await call(`/api/videos/${made.doc.id}?locale=en&draft=true&depth=0`, {
            method: "PATCH",
            body: JSON.stringify({ title: item.en }),
          });
      }
      created++;
    } catch (error) {
      failed++;
      console.error(`  not imported: ${item.source ?? item.slug ?? item.id}: ${error.message}`);
    }
  }
  console.log(
    `${collection}: ${created} ${dryRun ? "would be created" : "created as drafts"}, ${skipped} already there.`,
  );
}
if (failed) {
  console.error(
    `${failed} could not be imported (listed above). Fix the cause and run again: what is in is skipped.`,
  );
  process.exit(1);
}
