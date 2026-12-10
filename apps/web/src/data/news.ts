import type { Tone } from "./home";
import { cmsContent, cmsEnabled, type SiteImage } from "../lib/cms";

/**
 * News for the site. When the build is connected to the CMS (CMS_URL and CMS_API_KEY), these are the published
 * stories. Otherwise they are SAMPLE entries so the templates can be built and tested; sample pages are marked
 * `noindex` and carry a visible notice.
 */
export interface NewsItem {
  slug: string;
  date: string; // ISO
  title: string;
  lead: string;
  category: string;
  tone: Tone;
  /** Main photo from the CMS. Absent on sample entries, which show a placeholder. */
  image?: SiteImage | null;
  /** More photos, shown below the text. */
  gallery?: SiteImage[];
  /** Body as HTML made from the CMS rich text (src/lib/richtext.ts). Absent on sample entries. */
  bodyHtml?: string;
  /** The English version, when one exists (English news is a curated selection, D10). */
  en: { slug: string; title: string; lead: string; category: string; bodyHtml?: string } | null;
}

const filler = {
  lt: [
    "Šis pastraipos tekstas yra pavyzdinis – jis parodo, kaip atrodys ilgesnis naujienos tekstas: eilutės ilgis, tarpai tarp pastraipų ir antraščių hierarchija. Tikras turinys bus perkeltas iš dabartinės svetainės.",
    "Antroji pavyzdinė pastraipa tikrina, ar tekstą patogu skaityti telefone ir dideliame ekrane. Eilutės ilgis ribojamas, kad akis lengvai rastų kitos eilutės pradžią.",
  ],
  en: [
    "This paragraph is sample text. It shows how a longer news story will look: line length, spacing between paragraphs and the heading hierarchy. Real content will be moved from the current website.",
    "The second sample paragraph checks that the text is comfortable to read on a phone and on a large screen. Line length is limited so the eye finds the start of the next line easily.",
  ],
};
export const sampleBody = filler;

/** Plain colour tiles, so the gallery and its viewer are built and tested without real photos. */
const sampleGallery: SiteImage[] = [1, 2, 3, 4].map((n) => ({
  src: `/sample/pavyzdys-${n}.webp`,
  srcset: `/sample/pavyzdys-${n}.webp 1200w`,
  width: 1200,
  height: 900,
  alt: { lt: `Pavyzdinė nuotrauka ${n}`, en: `Sample photo ${n}` },
  credit: null,
}));

const sampleNews: NewsItem[] = [
  {
    slug: "pavyzdine-naujiena-1",
    date: "2026-12-02",
    title: "Pavyzdinė naujienos antraštė, kuri užima dvi eilutes ir nenukerpama",
    lead: "Pavyzdinis naujienos įvadas – vienas ar du sakiniai, kurie paaiškina, kas įvyko ir kodėl tai svarbu.",
    category: "Studijos",
    tone: "warm",
    gallery: sampleGallery,
    en: {
      slug: "sample-news-1",
      title: "Sample news headline that runs to two lines and is never cut off",
      lead: "A sample introduction: one or two sentences that explain what happened and why it matters.",
      category: "Studies",
    },
  },
  {
    slug: "pavyzdine-naujiena-2",
    date: "2026-12-01",
    title: "Trumpa pavyzdinė antraštė",
    lead: "Trumpas pavyzdinis įvadas.",
    category: "Renginiai",
    tone: "purple",
    en: null,
  },
  {
    slug: "pavyzdine-naujiena-3",
    date: "2026-11-28",
    title: "Ilgesnė pavyzdinė antraštė, kad pamatytume, kaip tekstas laužomas",
    lead: "Dar vienas pavyzdinis įvadas, šiek tiek ilgesnis, kad sąraše matytųsi kelios eilutės teksto.",
    category: "Mokslas",
    tone: "olive",
    en: null,
  },
  {
    slug: "pavyzdine-naujiena-4",
    date: "2025-11-20",
    title: "Pernykštė pavyzdinė naujiena archyvui pagal metus išbandyti",
    lead: "Šis įrašas rodo, kaip naujienos grupuojamos pagal metus.",
    category: "Studijos",
    tone: "ink",
    en: null,
  },
];

/** True while the site shows sample entries instead of real news. */
export const newsIsSample = !cmsEnabled;

const TONES: Tone[] = ["warm", "purple", "olive", "ink"];
export const news: NewsItem[] = cmsEnabled
  ? ((await cmsContent())?.news ?? []).map((n, i) => ({ ...n, tone: TONES[i % TONES.length] ?? "ink" }))
  : sampleNews;

export const yearOf = (item: NewsItem): string => item.date.slice(0, 4);
export const ltPath = (item: NewsItem): string => `/naujienos/${yearOf(item)}/${item.slug}/`;
export const enPath = (item: NewsItem): string | null =>
  item.en ? `/news/${yearOf(item)}/${item.en.slug}/` : null;
