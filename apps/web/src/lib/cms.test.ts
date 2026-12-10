import { describe, expect, it } from "vitest";
import {
  documentGroups,
  mapEvent,
  mapGallery,
  mapImage,
  mapNews,
  mapPage,
  mapPageDocuments,
  mapVideos,
  splitEvents,
  vilniusDate,
} from "./cms";

describe("CMS content mapping", () => {
  const base = {
    id: 1,
    title: { lt: "Antraštė", en: null },
    slug: { lt: "antraste", en: null },
    lead: { lt: "Įvadas." },
    publishedAt: "2026-12-31T22:30:00.000Z",
    category: "research",
  };

  it("uses the Lithuanian calendar date, not UTC", () => {
    expect(vilniusDate("2026-12-31T22:30:00.000Z")).toBe("2027-01-01");
    expect(vilniusDate("2026-06-30T20:59:00.000Z")).toBe("2026-06-30");
    expect(vilniusDate("2026-06-30T21:00:00.000Z")).toBe("2026-07-01");
  });

  it("maps a Lithuanian-only story with no English version", () => {
    expect(mapNews(base)).toMatchObject({
      slug: "antraste",
      date: "2027-01-01",
      category: "Mokslas",
      en: null,
    });
  });

  it("offers English only when headline, slug and introduction are all there", () => {
    const partial = { ...base, title: { lt: "Antraštė", en: "Headline" } };
    expect(mapNews(partial)?.en).toBeNull();
    const full = {
      ...partial,
      slug: { lt: "antraste", en: "headline" },
      lead: { lt: "Įvadas.", en: "Lead." },
    };
    expect(mapNews(full)?.en).toMatchObject({ slug: "headline", title: "Headline", category: "Research" });
  });

  it("skips stories that lack required Lithuanian fields", () => {
    expect(mapNews({ ...base, lead: {} })).toBeNull();
  });
});

const para = (text: string) => ({ type: "paragraph", children: [{ type: "text", text, format: 0 }] });
const rich = (...children: unknown[]) => ({ root: { type: "root", children } });

describe("CMS images", () => {
  const media = {
    alt: { lt: "Kariūnai rikiuotėje", en: null },
    credit: "LKA",
    filename: "rikiuote.webp",
    width: 2000,
    height: 1333,
    sizes: {
      w480: { filename: "rikiuote-480x320.webp", width: 480, height: 320 },
      w960: { filename: "rikiuote-960x640.webp", width: 960, height: 640 },
      // The CMS leaves a size empty when the upload is smaller than it.
      w1600: { filename: null, width: null, height: null },
    },
  };

  it("builds a srcset from the sizes that exist, smallest first", () => {
    expect(mapImage(media)).toEqual({
      src: "/cms-media/rikiuote.webp",
      srcset:
        "/cms-media/rikiuote-480x320.webp 480w, /cms-media/rikiuote-960x640.webp 960w, /cms-media/rikiuote.webp 2000w",
      width: 2000,
      height: 1333,
      alt: { lt: "Kariūnai rikiuotėje", en: "Kariūnai rikiuotėje" },
      credit: "LKA",
    });
  });

  it("refuses file names that could escape the media folder", () => {
    for (const filename of ["../../etc/passwd", "a/b.webp", ".hidden", "", "x y.webp", 'x".webp']) {
      expect(mapImage({ ...media, sizes: {}, filename })).toBeNull();
    }
    expect(mapImage(7)).toBeNull();
    expect(mapImage(null)).toBeNull();
  });
});

describe("CMS events", () => {
  const event = (slug: string, startsAt: string, endsAt?: string) =>
    mapEvent({
      title: { lt: slug, en: slug === "b" ? "B" : null },
      slug: { lt: slug },
      startsAt,
      ...(endsAt && { endsAt }),
    })!;
  const all = [
    event("a", "2026-12-01T08:00:00Z"),
    event("b", "2026-12-10T08:00:00Z"),
    event("c", "2026-12-05T08:00:00Z"),
    event("d", "2026-11-30T08:00:00Z", "2026-12-04T08:00:00Z"),
    event("e", "2026-10-01T08:00:00Z"),
  ];

  it("lists upcoming events soonest first and past events latest first", () => {
    const { upcoming, past } = splitEvents(all, new Date("2026-12-03T12:00:00Z"));
    // "d" started in the past but is still running, so it is upcoming.
    expect(upcoming.map((e) => e.id)).toEqual(["d", "c", "b"]);
    expect(past.map((e) => e.id)).toEqual(["a", "e"]);
  });

  it("has English text only when an English title exists", () => {
    expect(all[0]!.text.en).toBeNull();
    expect(all[1]!.text.en).toMatchObject({ title: "B" });
  });
});

describe("CMS videos", () => {
  it("orders by year, then newest added; keeps English titles; drops what is not a video id", () => {
    const v = (youtube: string, year: number, createdAt: string, en: string | null = null) => ({
      title: { lt: `LT ${youtube}`, en },
      youtube,
      year,
      createdAt,
    });
    const videos = mapVideos([
      v("aaaaaaaaaaa", 2025, "2026-01-01T10:00:00Z"),
      v("bbbbbbbbbbb", 2026, "2026-02-01T10:00:00Z", "B"),
      v("ccccccccccc", 2025, "2026-03-01T10:00:00Z"),
      v("https://evil.example/x", 2026, "2026-04-01T10:00:00Z"),
    ]);
    expect(videos.map((x) => x.id)).toEqual(["bbbbbbbbbbb", "ccccccccccc", "aaaaaaaaaaa"]);
    expect(videos[0]).toEqual({ id: "bbbbbbbbbbb", year: 2026, lt: "LT bbbbbbbbbbb", en: "B" });
    expect(videos[1]).not.toHaveProperty("en");
  });
});

describe("CMS pages", () => {
  it("uses the review date when set, in Lithuanian time, and keeps languages apart", () => {
    const page = mapPage({
      route: "instFaq",
      intro: { lt: "Įvadas" },
      body: { lt: rich(para("Tekstas")), en: null },
      reviewedAt: "2026-11-30T23:30:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
    });
    expect(page.updated).toBe("2026-12-01");
    expect(page.text.lt).toEqual({ intro: "Įvadas", bodyHtml: "<p>Tekstas</p>" });
    expect(page.text.en).toBeNull();
  });

  it("renders images and documents placed in the text, and nothing for unknown uploads", () => {
    const page = mapPage({
      route: "instLegal",
      updatedAt: "2026-10-01T10:00:00.000Z",
      body: {
        lt: rich(
          {
            type: "upload",
            relationTo: "documents",
            value: { filename: "isakymas.pdf", filesize: 2_400_000, title: { lt: 'Įsakymas "A" <1>' } },
          },
          {
            type: "upload",
            relationTo: "media",
            value: { alt: { lt: "Alt" }, filename: "f.webp", width: 800, height: 600 },
          },
          { type: "upload", relationTo: "users", value: { email: "x@example.test" } },
          { type: "upload", relationTo: "documents", value: 12 },
        ),
      },
    });
    expect(page.text.lt?.bodyHtml).toBe(
      '<p><a class="doc-link" href="/cms-docs/isakymas.pdf">Įsakymas &quot;A&quot; &lt;1&gt; (PDF, 2.3 MB)</a></p>' +
        '<figure><img src="/cms-media/f.webp" srcset="/cms-media/f.webp 800w" sizes="(min-width: 48rem) 44rem, 100vw" width="800" height="600" alt="Alt" loading="lazy" decoding="async"></figure>',
    );
  });
});

describe("gallery and page documents", () => {
  const picture = (name: string) => ({ filename: name, width: 800, height: 600, alt: { lt: "Aprašas" } });

  it("keeps the editor's order of gallery pictures and drops what is not a picture", () => {
    const gallery = mapGallery([picture("a.webp"), 7, picture("b.webp"), null]);
    expect(gallery.map((g) => g.src)).toEqual(["/cms-media/a.webp", "/cms-media/b.webp"]);
    expect(mapGallery(undefined)).toEqual([]);
    const story = {
      id: 1,
      title: { lt: "Antraštė" },
      slug: { lt: "antraste" },
      lead: { lt: "Įvadas." },
      publishedAt: "2026-12-01T10:00:00.000Z",
      category: "academy",
      gallery: [picture("c.webp")],
    };
    expect(mapNews(story)?.gallery).toHaveLength(1);
  });

  const doc = (n: number, extra: object = {}) => ({
    title: { lt: `Dokumentas ${n}` },
    page: "/administracine-informacija/",
    listed: true,
    filename: `d${n}.pdf`,
    filesize: 2048,
    createdAt: `2026-12-0${n}T10:00:00.000Z`,
    ...extra,
  });

  it("lists only ticked documents that name a page, newest first", () => {
    const pages = mapPageDocuments([
      doc(1),
      doc(2, { listed: false }),
      doc(3),
      doc(4, { page: "" }),
      doc(5, { filename: "../x.pdf" }),
      doc(6, { page: "/karjera/" }),
    ]);
    expect([...pages.keys()].sort()).toEqual(["/administracine-informacija/", "/karjera/"]);
    expect(pages.get("/administracine-informacija/")?.map((d) => d.href)).toEqual([
      "/cms-docs/d3.pdf",
      "/cms-docs/d1.pdf",
    ]);
    expect(pages.get("/karjera/")?.[0]).toMatchObject({
      size: "2 KB",
      title: { lt: "Dokumentas 6", en: null },
    });
  });

  it("groups a page's documents under their subheadings; English shows only translated ones", () => {
    const docs =
      mapPageDocuments([
        doc(1, { group: { lt: "2025 m." } }),
        doc(2, { group: { lt: "2026 m.", en: "2026" }, title: { lt: "Ataskaita", en: "Report" } }),
        doc(3, { group: { lt: "2026 m." } }),
        doc(4),
      ]).get("/administracine-informacija/") ?? [];
    expect(documentGroups(docs, "lt").map((g) => [g.heading, g.docs.length])).toEqual([
      ["", 1],
      ["2026 m.", 2],
      ["2025 m.", 1],
    ]);
    expect(documentGroups(docs, "en")).toEqual([
      { heading: "2026", docs: [{ href: "/cms-docs/d2.pdf", title: "Report", size: "2 KB" }] },
    ]);
  });
});
