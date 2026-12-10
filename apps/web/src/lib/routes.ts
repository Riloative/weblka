import type { Locale } from "./i18n";

// Kept local (not imported from i18n.ts) so this file has no runtime imports and can be used by tests and tools.
const DEFAULT_LOCALE: Locale = "lt";

/**
 * One entry per page: its Lithuanian path and, where a curated English page exists or is planned (D10), its English path.
 * Lithuanian is served at the root; English lives under /en/ with English slugs (docs/sitemap.md).
 */
export const ROUTES = {
  home: { lt: "/", en: "/" },
  admissions: { lt: "/stojantiesiems/", en: "/admissions/" },
  parents: { lt: "/stojantiesiems/tevams/", en: null },
  stories: { lt: "/stojantiesiems/istorijos/", en: null },
  whyLka: { lt: "/stojantiesiems/kodel-lka/", en: "/admissions/why-lka/" },
  prepare: { lt: "/stojantiesiems/pasiruosimas/", en: "/admissions/prepare/" },
  cadetLife: { lt: "/stojantiesiems/kariuno-gyvenimas/", en: "/admissions/cadet-life/" },
  serviceLk: { lt: "/stojantiesiems/tarnyba-lietuvos-kariuomeneje/", en: "/admissions/service/" },
  withdrawal: { lt: "/stojantiesiems/studiju-nutraukimas/", en: "/admissions/leaving-the-studies/" },
  studies: { lt: "/studijos/", en: "/studies/" },
  bachelor: { lt: "/studijos/nuolatines-bakalauro-studijos/", en: "/studies/bachelor/" },
  universityStudies: {
    lt: "/studijos/nuolatines-bakalauro-studijos/universitetines-studijos/",
    en: "/studies/bachelor/university-studies/",
  },
  progDefence: {
    lt: "/studijos/nuolatines-bakalauro-studijos/gynybos-studijos/",
    en: "/studies/bachelor/defence-studies/",
  },
  progTech: {
    lt: "/studijos/nuolatines-bakalauro-studijos/gynybos-technologijos/",
    en: "/studies/bachelor/defence-technologies/",
  },
  leadership: {
    lt: "/studijos/nuolatines-bakalauro-studijos/karine-lyderyste/",
    en: "/studies/bachelor/military-leadership/",
  },
  militaryTraining: {
    lt: "/studijos/nuolatines-bakalauro-studijos/karinis-rengimas/",
    en: "/studies/bachelor/military-training/",
  },
  soldiers: { lt: "/studijos/kariams/", en: "/studies/for-soldiers/" },
  partTime: { lt: "/studijos/istestines-bakalauro-studijos/", en: "/studies/part-time-bachelor/" },
  masters: { lt: "/studijos/magistrantura/", en: "/studies/masters/" },
  masterDefence: { lt: "/studijos/magistrantura/gynybos-studijos/", en: "/studies/masters/defence-studies/" },
  masterDiplomacy: {
    lt: "/studijos/magistrantura/karine-diplomatija/",
    en: "/studies/masters/military-diplomacy/",
  },
  doctorate: { lt: "/studijos/doktorantura/", en: "/studies/doctorate/" },
  officerCourses: { lt: "/studijos/karininku-kursai/", en: "/studies/officer-courses/" },
  languageCourses: { lt: "/studijos/kalbu-kursai/", en: "/studies/language-courses/" },
  international: { lt: "/studijos/tarptautines-studijos/", en: "/studies/international/" },
  jkvm: {
    lt: "/studijos/jaunesniuju-karininku-vadu-mokymai/",
    en: "/studies/junior-officer-command-training/",
  },
  community: { lt: "/studijos/bendruomenei/", en: null },
  research: { lt: "/mokslas/", en: "/research/" },
  researchActivity: { lt: "/mokslas/moksline-veikla/", en: "/research/activity/" },
  researchGroups: { lt: "/mokslas/mokslo-grupes/", en: "/research/groups/" },
  researchProjects: { lt: "/mokslas/projektai/", en: "/research/projects/" },
  postdoc: { lt: "/mokslas/podoktorantura/", en: "/research/postdoctoral-fellowships/" },
  conferences: { lt: "/mokslas/konferencijos/", en: "/research/conferences/" },
  journals: { lt: "/mokslas/zurnalai/", en: "/research/journals/" },
  publications: { lt: "/mokslas/leidiniai/", en: "/research/publications/" },
  library: { lt: "/mokslas/biblioteka/", en: "/research/library/" },
  libraryResources: { lt: "/mokslas/biblioteka/istekliai/", en: "/research/library/resources/" },
  about: { lt: "/apie/", en: "/about/" },
  strategy: { lt: "/apie/strategija/", en: "/about/strategy/" },
  history: { lt: "/apie/istorija/", en: "/about/history/" },
  accreditation: { lt: "/apie/akreditacija/", en: "/about/accreditation/" },
  quality: { lt: "/apie/kokybe/", en: "/about/quality/" },
  academicEthics: { lt: "/apie/akademine-etika/", en: "/about/academic-ethics/" },
  equalOpportunities: { lt: "/apie/lygios-galimybes/", en: "/about/equal-opportunities/" },
  alumni: { lt: "/apie/alumni/", en: "/about/alumni/" },
  cooperation: { lt: "/apie/bendradarbiavimas/", en: "/about/cooperation/" },
  support: { lt: "/apie/parama-visuomenei/", en: "/about/support/" },
  news: { lt: "/naujienos/", en: "/news/" },
  newsFeed: { lt: "/naujienos/rss.xml", en: "/news/rss.xml" },
  press: { lt: "/naujienos/spaudai/", en: "/press/" },
  events: { lt: "/renginiai/", en: "/events/" },
  videos: { lt: "/naujienos/videoteka/", en: "/news/videos/" },
  contacts: { lt: "/kontaktai/", en: "/contacts/" },
  search: { lt: "/paieska/", en: "/search/" },
  easyRead: { lt: "/lengvai-suprantama-kalba/", en: null },
  signLanguage: { lt: "/gestu-kalba/", en: null },
  siteIndex: { lt: "/informacijos-rodykle/", en: "/site-index/" },
  accessibility: { lt: "/prieinamumas/", en: "/accessibility/" },
  cookies: { lt: "/slapukai/", en: "/cookies/" },
  newsletterConfirm: { lt: "/naujienlaiskis/patvirtinimas/", en: "/newsletter/confirm/" },
  // Resolution 480, p. 13: Lithuanian names are fixed by law (docs/compliance-480.md).
  instStructure: { lt: "/struktura-ir-kontaktai/", en: "/structure-and-contacts/" },
  instLegal: { lt: "/teisine-informacija/", en: "/legal-information/" },
  instActivities: { lt: "/veiklos-sritys/", en: null },
  instWhistleblowers: { lt: "/praneseju-apsauga/", en: "/whistleblower-protection/" },
  instAnticorruption: { lt: "/korupcijos-prevencija/", en: "/corruption-prevention/" },
  instAdministrative: { lt: "/administracine-informacija/", en: "/administrative-information/" },
  instServices: { lt: "/paslaugos/", en: "/services/" },
  instOpenData: { lt: "/atviri-duomenys/", en: null },
  instDataProtection: { lt: "/asmens-duomenu-apsauga/", en: "/privacy/" },
  instLinks: { lt: "/nuorodos/", en: null },
  instFaq: { lt: "/duk/", en: "/faq/" },
  instConsultation: { lt: "/konsultavimasis/", en: null },
  instCareers: { lt: "/karjera/", en: "/careers/" },
  notFound: { lt: "/404/", en: null },
} as const satisfies Record<string, { lt: string; en: string | null }>;

export type RouteId = keyof typeof ROUTES;

/** True when the page has a version in this language. */
export function hasLocale(id: RouteId, locale: Locale): boolean {
  return ROUTES[id][locale] !== null;
}

/** The locale a link will actually land on: the requested one, or Lithuanian when there is no English page. */
export function linkLocale(id: RouteId, locale: Locale): Locale {
  return hasLocale(id, locale) ? locale : DEFAULT_LOCALE;
}

/** URL path for a page in a language, with graceful fallback to the Lithuanian page. Optional `#fragment`. */
export function href(id: RouteId, locale: Locale, fragment = ""): string {
  const target = linkLocale(id, locale);
  const path = ROUTES[id][target] ?? ROUTES[id].lt;
  return (target === DEFAULT_LOCALE ? path : `/en${path}`) + fragment;
}

/**
 * Where the language switcher goes from this page: the equivalent page when one exists,
 * otherwise the other language's home page.
 */
export function switchHref(id: RouteId, to: Locale): string {
  return hasLocale(id, to) ? href(id, to) : href("home", to);
}
