import type { Tone } from "./home";
import type { RouteId } from "../lib/routes";

/**
 * Pages rendered by the generic page component. Each has a `kind` that selects its body.
 * Hubs list their child pages; the rest are small, mostly legally required pages.
 */
export type PageKind =
  | "hub"
  | "pending"
  /** Text kept in `src/content/pages/<route>.json`; a gap marker until that file exists. */
  | "article"
  | "contacts"
  | "community"
  | "events"
  | "siteIndex"
  | "accessibility"
  | "easyRead"
  | "signLanguage"
  | "search"
  | "cookies"
  | "newsletterConfirm";

export interface PageDef {
  route: RouteId;
  kind: PageKind;
  /** Parent page for the breadcrumb trail and eyebrow. */
  parent?: RouteId;
  /** Child pages listed on a hub. */
  children?: RouteId[];
  tone?: Tone;
  /** Utility pages reached only from a link (for example in an email) stay out of search engines. */
  noindex?: boolean;
}

const INST: RouteId[] = [
  "instStructure",
  "instLegal",
  "instActivities",
  "instWhistleblowers",
  "instAnticorruption",
  "instAdministrative",
  "instServices",
  "instOpenData",
  "instDataProtection",
  "instLinks",
  "instFaq",
  "instConsultation",
  "instCareers",
];

export const PAGES: PageDef[] = [
  { route: "universityStudies", kind: "article", parent: "bachelor", tone: "ink" },
  { route: "progDefence", kind: "article", parent: "bachelor", tone: "olive" },
  { route: "progTech", kind: "article", parent: "bachelor", tone: "ink" },
  { route: "leadership", kind: "article", parent: "bachelor", tone: "purple" },
  { route: "militaryTraining", kind: "article", parent: "bachelor", tone: "olive" },
  {
    route: "studies",
    kind: "hub",
    children: ["bachelor", "soldiers", "international", "jkvm", "community", "admissions"],
    tone: "olive",
  },
  {
    route: "research",
    kind: "hub",
    children: [
      "researchActivity",
      "researchGroups",
      "researchProjects",
      "postdoc",
      "conferences",
      "journals",
      "publications",
      "library",
    ],
    tone: "ink",
  },
  { route: "researchActivity", kind: "article", parent: "research", tone: "ink" },
  { route: "researchGroups", kind: "article", parent: "research", tone: "olive" },
  { route: "researchProjects", kind: "article", parent: "research", tone: "purple" },
  { route: "postdoc", kind: "article", parent: "research", tone: "ink" },
  { route: "conferences", kind: "article", parent: "research", tone: "olive" },
  { route: "journals", kind: "article", parent: "research", tone: "purple" },
  { route: "publications", kind: "article", parent: "research", tone: "ink" },
  { route: "library", kind: "article", parent: "research", tone: "olive" },
  { route: "libraryResources", kind: "article", parent: "library", tone: "ink" },
  {
    route: "about",
    kind: "hub",
    children: [
      "strategy",
      "history",
      "accreditation",
      "quality",
      "academicEthics",
      "equalOpportunities",
      "alumni",
      "cooperation",
      "support",
      "contacts",
      "press",
      ...INST,
    ],
    tone: "purple",
  },
  { route: "strategy", kind: "article", parent: "about", tone: "purple" },
  { route: "history", kind: "article", parent: "about", tone: "ink" },
  { route: "accreditation", kind: "article", parent: "about", tone: "olive" },
  { route: "quality", kind: "article", parent: "about", tone: "ink" },
  { route: "academicEthics", kind: "article", parent: "about", tone: "purple" },
  { route: "equalOpportunities", kind: "article", parent: "about", tone: "olive" },
  { route: "alumni", kind: "article", parent: "about", tone: "ink" },
  { route: "cooperation", kind: "article", parent: "about", tone: "olive" },
  { route: "support", kind: "article", parent: "about", tone: "ink" },
  { route: "contacts", kind: "contacts", tone: "ink" },
  { route: "parents", kind: "pending", parent: "admissions", tone: "warm" },
  { route: "stories", kind: "pending", parent: "admissions", tone: "purple" },
  { route: "whyLka", kind: "article", parent: "admissions", tone: "purple" },
  { route: "prepare", kind: "article", parent: "admissions", tone: "olive" },
  { route: "cadetLife", kind: "article", parent: "admissions", tone: "warm" },
  { route: "serviceLk", kind: "article", parent: "admissions", tone: "ink" },
  { route: "withdrawal", kind: "article", parent: "admissions", tone: "ink" },
  {
    route: "soldiers",
    kind: "hub",
    parent: "studies",
    children: ["partTime", "masters", "doctorate", "officerCourses", "languageCourses"],
    tone: "olive",
  },
  { route: "partTime", kind: "article", parent: "soldiers", tone: "olive" },
  { route: "masters", kind: "article", parent: "soldiers", tone: "ink" },
  { route: "masterDefence", kind: "article", parent: "masters", tone: "olive" },
  { route: "masterDiplomacy", kind: "article", parent: "masters", tone: "purple" },
  { route: "doctorate", kind: "article", parent: "soldiers", tone: "ink" },
  { route: "officerCourses", kind: "article", parent: "soldiers", tone: "olive" },
  { route: "languageCourses", kind: "article", parent: "soldiers", tone: "ink" },
  { route: "international", kind: "article", parent: "studies", tone: "purple" },
  { route: "jkvm", kind: "article", parent: "studies", tone: "olive" },
  { route: "community", kind: "community", parent: "studies", tone: "ink" },
  { route: "press", kind: "pending", parent: "news", tone: "grey" },
  { route: "events", kind: "events", parent: "news", tone: "ink" },
  { route: "videos", kind: "article", parent: "news", tone: "purple" },
  { route: "search", kind: "search", tone: "ink" },
  { route: "siteIndex", kind: "siteIndex", tone: "ink" },
  { route: "accessibility", kind: "accessibility", tone: "ink" },
  { route: "easyRead", kind: "easyRead", tone: "ink" },
  { route: "signLanguage", kind: "signLanguage", tone: "ink" },
  { route: "cookies", kind: "cookies", tone: "ink" },
  { route: "newsletterConfirm", kind: "newsletterConfirm", tone: "ink", noindex: true },
];

// Pages with their own component are not in PAGES; their place in the tree is recorded here.
const OTHER_PARENTS: Partial<Record<RouteId, RouteId>> = { bachelor: "studies", events: "news" };

/** The chain of sections above a page, outermost first: for the breadcrumb trail. */
export function ancestorsOf(route: RouteId): RouteId[] {
  const chain: RouteId[] = [];
  let current: RouteId | undefined = route;
  for (let i = 0; i < 6 && current; i++) {
    const def = PAGES.find((p) => p.route === current);
    current = def?.parent ?? OTHER_PARENTS[current];
    if (current) chain.unshift(current);
  }
  return chain;
}

/** The pages under a section, in menu order: used for the "more in this section" list. */
export const childrenOf = (parent: RouteId): RouteId[] =>
  PAGES.filter((p) => p.parent === parent).map((p) => p.route);

export const SITE_INDEX: {
  heading: "siteIndex.main" | "siteIndex.institutional" | "siteIndex.help";
  routes: RouteId[];
}[] = [
  {
    heading: "siteIndex.main",
    routes: [
      "home",
      "admissions",
      "whyLka",
      "prepare",
      "cadetLife",
      "serviceLk",
      "withdrawal",
      "parents",
      "stories",
      "studies",
      "bachelor",
      "universityStudies",
      "progDefence",
      "progTech",
      "leadership",
      "militaryTraining",
      "soldiers",
      "partTime",
      "masters",
      "masterDefence",
      "masterDiplomacy",
      "doctorate",
      "officerCourses",
      "languageCourses",
      "international",
      "jkvm",
      "community",
      "research",
      "researchActivity",
      "researchGroups",
      "researchProjects",
      "postdoc",
      "conferences",
      "journals",
      "publications",
      "library",
      "libraryResources",
      "about",
      "strategy",
      "history",
      "accreditation",
      "quality",
      "academicEthics",
      "equalOpportunities",
      "alumni",
      "news",
      "press",
      "events",
      "videos",
      "contacts",
    ],
  },
  { heading: "siteIndex.institutional", routes: INST },
  {
    heading: "siteIndex.help",
    routes: ["search", "easyRead", "signLanguage", "accessibility", "cookies", "newsFeed", "siteIndex"],
  },
];
