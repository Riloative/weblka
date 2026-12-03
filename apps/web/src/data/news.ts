import type { Tone } from "./home";

/**
 * SAMPLE news entries so the list and article templates can be built and tested.
 * Real news will come from the CMS, migrated from the current site (open item O6).
 * These pages are marked `noindex` and carry a visible notice.
 */
export interface NewsItem {
  slug: string;
  date: string; // ISO
  title: string;
  lead: string;
  category: string;
  tone: Tone;
  /** Slug of the English version, when one exists (English news is a curated selection, D10). */
  en: { slug: string; title: string; lead: string; category: string } | null;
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

export const news: NewsItem[] = [
  {
    slug: "pavyzdine-naujiena-1",
    date: "2026-12-02",
    title: "Pavyzdinė naujienos antraštė, kuri užima dvi eilutes ir nenukerpama",
    lead: "Pavyzdinis naujienos įvadas – vienas ar du sakiniai, kurie paaiškina, kas įvyko ir kodėl tai svarbu.",
    category: "Studijos",
    tone: "warm",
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

export const yearOf = (item: NewsItem): string => item.date.slice(0, 4);
export const ltPath = (item: NewsItem): string => `/naujienos/${yearOf(item)}/${item.slug}/`;
export const enPath = (item: NewsItem): string | null =>
  item.en ? `/news/${yearOf(item)}/${item.en.slug}/` : null;
