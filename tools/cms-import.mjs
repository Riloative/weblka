/**
 * Loads the file made by tools/make-cms-import.py into the CMS (docs/migration.md): stories and events as drafts,
 * their pictures and PDF documents, and the documents that belong to pages.
 * Also loads a video list (apps/web/src/content/videos.json: an array of { id, year, lt, en? }) into "videos".
 *
 *   CMS_IMPORT_KEY=<API key> node tools/cms-import.mjs <CMS address> <import file> [--files <crawl folder>] [--dry-run]
 *
 * The key belongs to a CMS user with the role "author": such an account can create drafts and cannot publish.
 * Nothing this loader does changes the public site: stories stay drafts (a published story gets a new draft and
 * its published version stays as it is), and page documents arrive unlisted.
 *
 * --files names the crawl folder, which holds files-done.jsonl and files/ (written by crawl-old-site.py
 * --files-list). Without it only text is loaded. With it:
 *   - a story or event that has no picture yet gets its old pictures: the first as the main picture, the rest as
 *     the gallery. One that already has a picture is left alone.
 *   - PDF documents a story links to are added at the end of its text, unless its text already holds a document.
 *   - documents of pages go to "Dokumentai" with the page's address and group, not listed.
 *
 * Safe to run again: stories, events and videos already in the CMS are not created twice, and a file is uploaded
 * once (it is recognised by the name this loader gives it).
 * On the server use deploy/scripts/import-content.sh. Needs Node 20+ and nothing else. The key is read from the
 * environment so that it never appears in a command line.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// Run as a file, the arguments start after the file's name; run inline (node -e, as import-content.sh does), right
// after "node".
const args = process.argv.slice(process.argv[1]?.endsWith(".mjs") ? 2 : 1).filter((a) => a !== "");
const dryRun = args.includes("--dry-run");
const filesAt = args.includes("--files") ? args[args.indexOf("--files") + 1] : null;
const [base, file] = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--files");
const key = process.env.CMS_IMPORT_KEY ?? "";
if (!base || !file || !key || (args.includes("--files") && !filesAt)) {
  console.error(
    "Usage: CMS_IMPORT_KEY=<key> node cms-import.mjs <CMS address> <import file> [--files <crawl folder>] [--dry-run]",
  );
  process.exit(2);
}
const parsed = JSON.parse(readFileSync(file, "utf8"));
// A bare array is a video list. It is loaded last-first, so that the CMS's "most recently added first" order
// shows the list in the order of the file.
const data = Array.isArray(parsed) ? { videos: [...parsed].reverse() } : parsed;

async function call(pathname, init = {}) {
  const headers = { Authorization: `users API-Key ${key}` };
  // A form with a file sets its own content type.
  if (typeof init.body === "string") headers["Content-Type"] = "application/json";
  const res = await fetch(base.replace(/\/+$/, "") + pathname, { ...init, headers });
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

// ---------- files from the crawl folder

/** Old address → downloaded file. Empty without --files. */
const downloaded = new Map();
if (filesAt) {
  const list = path.join(filesAt, "files-done.jsonl");
  if (!existsSync(list)) {
    console.error(`No files-done.jsonl in ${filesAt}: download the files first (docs/migration.md).`);
    process.exit(2);
  }
  for (const line of readFileSync(list, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    // The crawler names files itself (16 hex digits and an ending); anything else is not trusted as a path.
    if (typeof row.file === "string" && /^[0-9a-f]{16}\.[a-z0-9]{1,5}$/.test(row.file))
      downloaded.set(row.url, path.join(filesAt, "files", row.file));
  }
}

const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf" };
const LT = { ą: "a", č: "c", ę: "e", ė: "e", į: "i", š: "s", ų: "u", ū: "u", ž: "z" };
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[ąčęėįšųūž]/g, (c) => LT[c])
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const tally = { uploaded: 0, reused: 0, missing: 0, failed: 0 };

/**
 * Puts one downloaded file into "media" or "documents" and returns its id there; null when the crawl folder
 * does not have the file. `name` (no ending) is how the loader recognises the file on a second run.
 */
async function upload(collection, url, name, fields) {
  const local = downloaded.get(url);
  const type = TYPES[path.extname(local ?? "").toLowerCase()];
  if (!local || !type || !existsSync(local)) {
    tally.missing++;
    return null;
  }
  // The CMS stores every picture as WebP.
  const stored = name + (collection === "media" ? ".webp" : ".pdf");
  const found = await call(
    `/api/${collection}?depth=0&limit=1&where[filename][equals]=${encodeURIComponent(stored)}`,
  );
  if (found.docs[0]) {
    tally.reused++;
    return found.docs[0].id;
  }
  if (dryRun) {
    tally.uploaded++;
    return 0;
  }
  const form = new FormData();
  form.set("_payload", JSON.stringify(fields));
  form.set("file", new Blob([readFileSync(local)], { type }), name + path.extname(local).toLowerCase());
  const made = await call(`/api/${collection}?locale=lt&depth=0`, { method: "POST", body: form });
  tally.uploaded++;
  return made.doc.id;
}

/** A document placed in a text, as the editor stores it. */
const documentNode = (id) => ({
  type: "upload",
  version: 3,
  format: "",
  id: randomBytes(12).toString("hex"),
  fields: null,
  relationTo: "documents",
  value: id,
});
const withDocuments = (body, ids) => {
  const root = body?.root ?? {
    type: "root",
    format: "",
    indent: 0,
    version: 1,
    direction: null,
    children: [],
  };
  return { root: { ...root, children: [...root.children, ...ids.map(documentNode)] } };
};
const documentName = (title, url) =>
  `${slugify(title).slice(0, 60).replace(/-+$/, "") || "dokumentas"}-${createHash("sha1").update(url).digest("hex").slice(0, 8)}`;

/** Uploads a story's pictures and documents. Throws when one fails, so that the story is tried again next time. */
async function storyFiles(item) {
  const pictures = [];
  const total = item.pictures?.length ?? 0;
  for (const [i, url] of (item.pictures ?? []).entries()) {
    // Stand-in alternative text: the old site described none of its pictures. Editors improve it when reviewing.
    const alt = total > 1 ? `${item.title} (${i + 1} iš ${total})` : item.title;
    const id = await upload("media", url, `${item.slug.slice(0, 70)}-${String(i + 1).padStart(2, "0")}`, {
      alt,
    });
    if (id !== null) pictures.push(id);
  }
  const documents = [];
  for (const doc of item.files ?? []) {
    const title = doc.title || item.title;
    const id = await upload("documents", doc.url, documentName(title, doc.url), { title });
    if (id !== null) documents.push(id);
  }
  return { pictures, documents };
}

// ---------- stories, events, videos

/** The field that tells whether a record is already in the CMS, and the record's value for it. */
const identity = { news: ["slug", "slug"], events: ["slug", "slug"], videos: ["youtube", "id"] };
const find = async (collection, item) => {
  const [field, from] = identity[collection];
  const where = `where[${field}][equals]=${encodeURIComponent(item[from])}`;
  return (await call(`/api/${collection}?locale=lt&draft=true&depth=0&limit=1&${where}`)).docs[0] ?? null;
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
if (!filesAt && (data.documents?.length || data.news?.some((n) => n.pictures?.length)))
  console.log(
    "No --files folder given: only text is loaded, pictures and documents are left for a later run.",
  );

let failed = 0;
for (const collection of ["news", "events", "videos"]) {
  let created = 0;
  let skipped = 0;
  let illustrated = 0;
  if (!data[collection]) continue;
  for (const item of data[collection]) {
    try {
      const existing = await find(collection, item);
      const wantsFiles = filesAt && (item.pictures?.length || item.files?.length);
      // What this story still lacks. A story an editor has already given a picture or a document is left alone.
      const lacksPictures = !existing || (!existing.image && !existing.gallery?.length);
      const lacksDocuments = !existing || !JSON.stringify(existing.body ?? "").includes('"documents"');
      const files =
        wantsFiles && (lacksPictures || lacksDocuments)
          ? await storyFiles({
              ...item,
              pictures: lacksPictures ? item.pictures : [],
              files: lacksDocuments ? item.files : [],
            })
          : { pictures: [], documents: [] };
      const extra = {
        ...(files.pictures.length > 0 && { image: files.pictures[0], gallery: files.pictures.slice(1) }),
        ...(files.documents.length > 0 && {
          body: withDocuments(existing ? existing.body : item.body, files.documents),
        }),
      };
      if (Object.keys(extra).length > 0) illustrated++;
      if (existing) {
        skipped++;
        if (!dryRun && Object.keys(extra).length > 0)
          await call(`/api/${collection}/${existing.id}?locale=lt&draft=true&depth=0`, {
            method: "PATCH",
            body: JSON.stringify({ ...extra, _status: "draft" }),
          });
        continue;
      }
      if (!dryRun) {
        const made = await call(`/api/${collection}?locale=lt&draft=true&depth=0`, {
          method: "POST",
          body: JSON.stringify({ ...fields[collection](item), ...extra, _status: "draft" }),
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
    `${collection}: ${created} ${dryRun ? "would be created" : "created as drafts"}, ${skipped} already there` +
      (filesAt && collection !== "videos"
        ? `; ${illustrated} ${dryRun ? "would get" : "got"} pictures or documents.`
        : "."),
  );
}

// ---------- documents that belong to pages

if (filesAt && data.documents?.length) {
  const before = { ...tally };
  // Last-first, so that the website's "most recently added first" order shows each page's list in its old order.
  for (const doc of [...data.documents].reverse()) {
    try {
      await upload("documents", doc.url, documentName(doc.title, doc.url), {
        title: doc.title,
        page: doc.page,
        ...(doc.group && { group: doc.group }),
      });
    } catch (error) {
      failed++;
      tally.failed++;
      console.error(`  not imported: ${doc.url}: ${error.message}`);
    }
  }
  console.log(
    `documents for pages: ${tally.uploaded - before.uploaded} ${dryRun ? "would be uploaded" : "uploaded, not listed"}, ` +
      `${tally.reused - before.reused} already there.`,
  );
}
if (filesAt)
  console.log(
    `Files in all: ${tally.uploaded} ${dryRun ? "to upload" : "uploaded"}, ${tally.reused} already in the CMS, ` +
      `${tally.missing} not in the crawl folder (the old site did not give them, or they are not downloaded yet).`,
  );
if (failed) {
  console.error(
    `${failed} could not be imported (listed above). Fix the cause and run again: what is in is skipped.`,
  );
  process.exit(1);
}
