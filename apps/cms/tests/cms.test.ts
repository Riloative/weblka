import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPayload, type Payload } from "payload";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { slugify } from "../src/collections/shared";
import type { News, User } from "../src/payload-types";

// Needs a throwaway PostgreSQL (CI supplies one): CMS_TEST_DATABASE_URL=postgres://... pnpm test
const hasDb = Boolean(process.env.CMS_TEST_DATABASE_URL);
// The CMS answers in Lithuanian by default.
const DENIED = /neleidžiama|not allowed/i;
const NOT_FOUND_OR_DENIED = /neleidžiama|not allowed|nerast|not found/i;

describe("slugs", () => {
  it("turns Lithuanian headlines into clean ASCII slugs", () => {
    expect(slugify("Kariūnų priesaika: šventė Žemaičių aikštėje!")).toBe(
      "kariunu-priesaika-svente-zemaiciu-aiksteje",
    );
    expect(slugify("  Ąžuolas – ėjimas į 2027 m.  ")).toBe("azuolas-ejimas-i-2027-m");
    expect(slugify("x".repeat(200)).length).toBe(80);
  });
});

describe.skipIf(!hasDb)("CMS rules", () => {
  let payload: Payload;
  const users = {} as Record<
    "author" | "translator" | "approver" | "admin" | "builder",
    User & { collection: "users" }
  >;
  const as = (role: keyof typeof users) => ({ user: users[role], overrideAccess: false as const });
  const story = (title: string) => ({
    title,
    lead: "Įvadas.",
    publishedAt: "2026-12-01T10:00:00.000Z",
    category: "academy" as const,
  });
  const live = async (id: number) =>
    (await payload.find({ collection: "news", where: { id: { equals: id } }, draft: false, locale: "lt" }))
      .docs[0] as News;

  beforeAll(async () => {
    const { default: config } = await import("../src/payload.config");
    payload = await getPayload({ config });
    for (const collection of ["news", "events", "videos", "pages", "media", "documents", "users"] as const) {
      await payload.delete({ collection, where: { id: { exists: true } } });
    }
    for (const role of ["author", "translator", "approver", "admin", "builder"] as const) {
      const user = await payload.create({
        collection: "users",
        data: { email: `${role}@example.test`, password: "test-password-123", name: role, role },
      });
      users[role] = { ...user, collection: "users" };
    }
  });
  afterAll(async () => {
    await payload?.destroy();
  });

  it("nobody reads content without signing in", async () => {
    await payload.create({ collection: "news", data: { ...story("Vieša naujiena"), _status: "published" } });
    for (const collection of ["news", "events", "videos", "pages", "media", "documents", "users"] as const) {
      await expect(payload.find({ collection, overrideAccess: false })).rejects.toThrow(DENIED);
    }
  });

  it("an author writes drafts but cannot publish", async () => {
    const draft = await payload.create({
      collection: "news",
      data: story("Juodraštis"),
      draft: true,
      ...as("author"),
    });
    expect(draft._status).toBe("draft");
    expect(draft.slug).toBe("juodrastis");
    await expect(
      payload.update({ collection: "news", id: draft.id, data: { _status: "published" }, ...as("author") }),
    ).rejects.toThrow(DENIED);
    expect((await live(draft.id))._status).toBe("draft");
    await expect(
      payload.create({
        collection: "news",
        data: { ...story("Iškart paskelbta"), _status: "published" },
        ...as("author"),
      }),
    ).rejects.toThrow(DENIED);
    const leaked = await payload.find({
      collection: "news",
      where: { title: { equals: "Iškart paskelbta" } },
      locale: "lt",
    });
    expect(leaked.totalDocs).toBe(0);
  });

  it("a video is stored by its YouTube id, once, and an author cannot publish it", async () => {
    const draft = await payload.create({
      collection: "videos",
      data: { title: "Priesaika", youtube: " https://youtu.be/dQw4w9WgXcQ?si=abc ", year: 2026 },
      draft: true,
      locale: "lt",
      ...as("author"),
    });
    expect(draft.youtube).toBe("dQw4w9WgXcQ");
    expect(draft._status).toBe("draft");
    await expect(
      payload.update({ collection: "videos", id: draft.id, data: { _status: "published" }, ...as("author") }),
    ).rejects.toThrow(DENIED);
    await expect(
      payload.create({
        collection: "videos",
        data: { title: "Tas pats", youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", year: 2026 },
        locale: "lt",
        ...as("approver"),
      }),
    ).rejects.toThrow();
    await expect(
      payload.create({
        collection: "videos",
        data: {
          title: "Ne YouTube",
          youtube: "https://vimeo.com/123456789",
          year: 2026,
          _status: "published",
        },
        locale: "lt",
        ...as("approver"),
      }),
    ).rejects.toThrow();
  });

  it("an approver publishes; an author can then propose changes but not alter or remove the live story", async () => {
    const doc = await payload.create({
      collection: "news",
      data: story("Pirma versija"),
      draft: true,
      ...as("author"),
    });
    await payload.update({
      collection: "news",
      id: doc.id,
      data: { _status: "published" },
      ...as("approver"),
    });
    expect((await live(doc.id))._status).toBe("published");

    // A new draft on top of the published story: allowed, and the public version does not change.
    await payload.update({
      collection: "news",
      id: doc.id,
      data: { title: "Antra versija" },
      draft: true,
      ...as("author"),
    });
    expect(await live(doc.id)).toMatchObject({ _status: "published", title: "Pirma versija" });

    // Changing the live story directly, unpublishing it or deleting it: refused, and nothing changes.
    await expect(
      payload.update({ collection: "news", id: doc.id, data: { title: "Tiesiai į eterį" }, ...as("author") }),
    ).rejects.toThrow(DENIED);
    await expect(
      payload.update({ collection: "news", id: doc.id, data: { _status: "draft" }, ...as("author") }),
    ).rejects.toThrow(DENIED);
    await expect(payload.delete({ collection: "news", id: doc.id, ...as("author") })).rejects.toThrow(DENIED);
    expect(await live(doc.id)).toMatchObject({ _status: "published", title: "Pirma versija" });

    // The approver publishes the proposed change.
    await payload.update({
      collection: "news",
      id: doc.id,
      data: { title: "Antra versija", _status: "published" },
      ...as("approver"),
    });
    expect((await live(doc.id)).title).toBe("Antra versija");
  });

  it("a translator edits English only and cannot publish", async () => {
    const doc = await payload.create({
      collection: "news",
      data: story("Verčiama naujiena"),
      draft: true,
      ...as("author"),
    });
    await payload.update({
      collection: "news",
      id: doc.id,
      locale: "en",
      data: { title: "Story in translation", lead: "Lead." },
      draft: true,
      ...as("translator"),
    });
    await expect(
      payload.update({
        collection: "news",
        id: doc.id,
        locale: "lt",
        data: { title: "Pakeista" },
        draft: true,
        ...as("translator"),
      }),
    ).rejects.toThrow(DENIED);
    await expect(
      payload.update({
        collection: "news",
        id: doc.id,
        locale: "en",
        data: { _status: "published" },
        ...as("translator"),
      }),
    ).rejects.toThrow(DENIED);
    const both = await payload.findByID({ collection: "news", id: doc.id, locale: "all", draft: true });
    expect(both.title).toEqual({ lt: "Verčiama naujiena", en: "Story in translation" });
    expect(both.slug).toEqual({ lt: "verciama-naujiena", en: "story-in-translation" });
  });

  it("English stays empty until someone writes it", async () => {
    const doc = await payload.create({ collection: "news", data: story("Tik lietuviškai"), draft: true });
    const en = await payload.findByID({ collection: "news", id: doc.id, locale: "en", draft: true });
    expect(en.title ?? null).toBeNull();
  });

  it("the site builder reads published content only and can change nothing", async () => {
    await payload.create({ collection: "news", data: story("Slaptas juodraštis"), draft: true });
    const seen = await payload.find({ collection: "news", locale: "lt", limit: 100, ...as("builder") });
    expect(seen.docs.length).toBeGreaterThan(0);
    expect(seen.docs.every((d) => d._status === "published")).toBe(true);
    expect(seen.docs.map((d) => d.title)).not.toContain("Slaptas juodraštis");
    const drafts = await payload.find({
      collection: "news",
      locale: "lt",
      draft: true,
      limit: 100,
      ...as("builder"),
    });
    expect(drafts.docs.map((d) => d.title)).not.toContain("Slaptas juodraštis");
    await expect(
      payload.create({ collection: "news", data: story("x"), draft: true, ...as("builder") }),
    ).rejects.toThrow(DENIED);
    await expect(payload.find({ collection: "users", ...as("builder") })).resolves.toMatchObject({
      totalDocs: 1,
    });
  });

  it("nobody can raise their own role, and only administrators manage users", async () => {
    await payload.update({
      collection: "users",
      id: users.author.id,
      data: { role: "admin", name: "Naujas vardas" },
      ...as("author"),
    });
    const after = await payload.findByID({ collection: "users", id: users.author.id });
    expect(after).toMatchObject({ role: "author", name: "Naujas vardas" });
    await expect(
      payload.create({
        collection: "users",
        data: { email: "x@example.test", password: "test-password-123", name: "x", role: "admin" },
        ...as("approver"),
      }),
    ).rejects.toThrow(DENIED);
    await expect(
      payload.update({ collection: "users", id: users.admin.id, data: { name: "Hacked" }, ...as("author") }),
    ).rejects.toThrow(NOT_FOUND_OR_DENIED);
    const seen = await payload.find({ collection: "users", ...as("author") });
    expect(seen.docs.map((u) => u.email)).toEqual(["author@example.test"]);
  });

  it("pages are a fixed set: one per route, added by administrators only", async () => {
    const data = { route: "instFaq" as const };
    await expect(
      payload.create({ collection: "pages", data, draft: true, ...as("approver") }),
    ).rejects.toThrow(DENIED);
    await payload.create({ collection: "pages", data, draft: true, ...as("admin") });
    await expect(
      payload.create({ collection: "pages", data, draft: true, ...as("admin") }),
    ).rejects.toThrow();
  });

  it("uploaded images are re-encoded to WebP without EXIF or GPS data", async () => {
    const withExif = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#889152" } })
      .withExif({
        IFD0: { Artist: "Vardenis Pavardenis", Copyright: "secret" },
        IFD3: { GPSLatitudeRef: "N" },
      })
      .jpeg()
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();
    const media = await payload.create({
      collection: "media",
      data: { alt: "Žalias stačiakampis" },
      file: { data: withExif, mimetype: "image/jpeg", name: "IMG_0001.jpg", size: withExif.length },
      ...as("author"),
    });
    expect(media.mimeType).toBe("image/webp");
    expect(media.filename).toMatch(/\.webp$/);
    const dir = process.env.CMS_MEDIA_DIR as string;
    for (const name of [media.filename, media.sizes?.w480?.filename, media.sizes?.w960?.filename]) {
      const stored = readFileSync(join(dir, name as string));
      const meta = await sharp(stored).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.exif).toBeUndefined();
      expect(stored.includes("Pavardenis")).toBe(false);
    }
    await expect(
      payload.create({
        collection: "media",
        data: { alt: "svg" },
        file: {
          data: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
          mimetype: "image/svg+xml",
          name: "x.svg",
          size: 40,
        },
        ...as("author"),
      }),
    ).rejects.toThrow();
  });

  it("a document is listed on a page only by someone who may publish", async () => {
    const pdf = Buffer.from("%PDF-1.4\nxref\n0 0\ntrailer\n<<>>\nstartxref\n9\n%%EOF\n");
    const file = { data: pdf, mimetype: "application/pdf", name: "ataskaita.pdf", size: pdf.length };
    const doc = await payload.create({
      collection: "documents",
      // An author asks for "listed" and does not get it.
      data: { title: "Ataskaita", page: "/administracine-informacija/", group: "2026 m.", listed: true },
      file,
      locale: "lt",
      ...as("author"),
    });
    expect(doc).toMatchObject({ page: "/administracine-informacija/", group: "2026 m.", listed: false });
    const tried = await payload.update({
      collection: "documents",
      id: doc.id,
      data: { listed: true },
      locale: "lt",
      ...as("author"),
    });
    expect(tried.listed).toBe(false);
    const listed = await payload.update({
      collection: "documents",
      id: doc.id,
      data: { listed: true },
      locale: "lt",
      ...as("approver"),
    });
    expect(listed.listed).toBe(true);
    // The page is written as an address of the Lithuanian site, nothing else.
    for (const page of ["administracine-informacija", "/Apie/", "https://example.test/", "/a/../b/"]) {
      await expect(
        payload.update({
          collection: "documents",
          id: doc.id,
          data: { page },
          locale: "lt",
          ...as("approver"),
        }),
      ).rejects.toThrow();
    }
  });

  it("a story keeps a gallery of pictures in the editor's order", async () => {
    const picture = async (alt: string) =>
      payload.create({
        collection: "media",
        data: { alt },
        file: {
          data: await sharp({ create: { width: 40, height: 30, channels: 3, background: "#760038" } })
            .png()
            .toBuffer(),
          mimetype: "image/png",
          name: `${alt}.png`,
          size: 1,
        },
        locale: "lt",
        ...as("author"),
      });
    const [a, b, c] = [await picture("pirma"), await picture("antra"), await picture("trecia")];
    const story = await payload.create({
      collection: "news",
      data: {
        title: "Su galerija",
        lead: "Įvadas.",
        publishedAt: "2026-12-09T10:00:00.000Z",
        category: "academy",
        image: a.id,
        gallery: [c.id, b.id],
      },
      locale: "lt",
      draft: true,
      depth: 0,
      ...as("author"),
    });
    expect(story.gallery).toEqual([c.id, b.id]);
  });

  it("scheduled publishing runs with the rights of whoever scheduled it", async () => {
    const byApprover = await payload.create({
      collection: "news",
      data: story("Suplanuota tvirtintojo"),
      draft: true,
    });
    const byAuthor = await payload.create({
      collection: "news",
      data: story("Suplanuota autoriaus"),
      draft: true,
    });
    for (const [doc, role] of [
      [byApprover, "approver"],
      [byAuthor, "author"],
    ] as const) {
      await payload.jobs.queue({
        task: "schedulePublish",
        input: {
          type: "publish",
          doc: { relationTo: "news", value: doc.id },
          user: { relationTo: "users", value: users[role].id },
        },
      });
    }
    await payload.jobs.run({ limit: 10 });
    expect((await live(byApprover.id))._status).toBe("published");
    expect((await live(byAuthor.id))._status).toBe("draft");
  });
});
