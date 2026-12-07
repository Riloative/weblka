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
  whyLka: { lt: "/stojantiesiems/kodel-lka/", en: null },
  prepare: { lt: "/stojantiesiems/pasiruosimas/", en: null },
  cadetLife: { lt: "/stojantiesiems/kariuno-gyvenimas/", en: null },
  serviceLk: { lt: "/stojantiesiems/tarnyba-lietuvos-kariuomeneje/", en: null },
  withdrawal: { lt: "/stojantiesiems/studiju-nutraukimas/", en: null },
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
  leadership: { lt: "/studijos/nuolatines-bakalauro-studijos/karine-lyderyste/", en: null },
  militaryTraining: { lt: "/studijos/nuolatines-bakalauro-studijos/karinis-rengimas/", en: null },
  soldiers: { lt: "/studijos/kariams/", en: null },
  partTime: { lt: "/studijos/istestines-bakalauro-studijos/", en: null },
  masters: { lt: "/studijos/magistrantura/", en: null },
  masterDefence: { lt: "/studijos/magistrantura/gynybos-studijos/", en: null },
  masterDiplomacy: { lt: "/studijos/magistrantura/karine-diplomatija/", en: null },
  doctorate: { lt: "/studijos/doktorantura/", en: null },
  officerCourses: { lt: "/studijos/karininku-kursai/", en: null },
  languageCourses: { lt: "/studijos/kalbu-kursai/", en: null },
  international: { lt: "/studijos/tarptautines-studijos/", en: "/studies/international/" },
  jkvm: { lt: "/studijos/jaunesniuju-karininku-vadu-mokymai/", en: null },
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
  about: { lt: "/apie/", en: "/about/" },
  strategy: { lt: "/apie/strategija/", en: "/about/strategy/" },
  history: { lt: "/apie/istorija/", en: "/about/history/" },
  accreditation: { lt: "/apie/akreditacija/", en: "/about/accreditation/" },
  quality: { lt: "/apie/kokybe/", en: "/about/quality/" },
  academicEthics: { lt: "/apie/akademine-etika/", en: "/about/academic-ethics/" },
  equalOpportunities: { lt: "/apie/lygios-galimybes/", en: "/about/equal-opportunities/" },
  alumni: { lt: "/apie/alumni/", en: "/about/alumni/" },
  cooperation: { lt: "/apie/bendradarbiavimas/", en: "/about/cooperation/" },
  support: { lt: "/apie/parama-visuomenei/", en: null },
  news: { lt: "/naujienos/", en: "/news/" },
  newsFeed: { lt: "/naujienos/rss.xml", en: "/news/rss.xml" },
  press: { lt: "/naujienos/spaudai/", en: "/press/" },
  events: { lt: "/renginiai/", en: "/events/" },
  contacts: { lt: "/kontaktai/", en: "/contacts/" },
  search: { lt: "/paieska/", en: "/search/" },
  easyRead: { lt: "/lengvai-suprantama-kalba/", en: null },
  signLanguage: { lt: "/gestu-kalba/", en: null },
  siteIndex: { lt: "/informacijos-rodykle/", en: "/site-index/" },
  accessibility: { lt: "/prieinamumas/", en: "/accessibility/" },
  cookies: { lt: "/slapukai/", en: "/cookies/" },
  newsletterConfirm: { lt: "/naujienlaiskis/patvirtinimas/", en: "/newsletter/confirm/" },
  // Resolution 480, p. 13: Lithuanian names are fixed by law (docs/compliance-480.md).
  instStructure: { lt: "/struktura-ir-kontaktai/", en: null },
  instLegal: { lt: "/teisine-informacija/", en: null },
  instActivities: { lt: "/veiklos-sritys/", en: null },
  instWhistleblowers: { lt: "/praneseju-apsauga/", en: null },
  instAnticorruption: { lt: "/korupcijos-prevencija/", en: null },
  instAdministrative: { lt: "/administracine-informacija/", en: null },
  instServices: { lt: "/paslaugos/", en: "/services/" },
  instOpenData: { lt: "/atviri-duomenys/", en: null },
  instDataProtection: { lt: "/asmens-duomenu-apsauga/", en: "/privacy/" },
  instLinks: { lt: "/nuorodos/", en: null },
  instFaq: { lt: "/duk/", en: "/faq/" },
  instConsultation: { lt: "/konsultavimasis/", en: null },
  instCareers: { lt: "/karjera/", en: null },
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
