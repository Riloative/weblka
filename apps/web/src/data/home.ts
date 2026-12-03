import type { MessageKey } from "../lib/i18n";

/**
 * Home page content model. Until the CMS exists (phase "content migration"), this file stands in for it.
 * `null` means "LKA has not supplied this yet": the component shows a visible gap marker, never an invented fact.
 */
export type Tone = "purple" | "ink" | "olive" | "warm" | "grey";

export interface Audience {
  title: MessageKey;
  desc: MessageKey;
  path: string;
  tone: Tone;
}
export const audiences: Audience[] = [
  { title: "aud.applicants", desc: "aud.applicantsDesc", path: "/stojantiesiems/", tone: "purple" },
  { title: "aud.parents", desc: "aud.parentsDesc", path: "/stojantiesiems/tevams/", tone: "warm" },
  { title: "aud.soldiers", desc: "aud.soldiersDesc", path: "/studijos/kariams/", tone: "olive" },
  { title: "aud.research", desc: "aud.researchDesc", path: "/mokslas/", tone: "ink" },
  { title: "aud.media", desc: "aud.mediaDesc", path: "/naujienos/spaudai/", tone: "grey" },
  { title: "aud.community", desc: "aud.communityDesc", path: "/studijos/bendruomenei/", tone: "purple" },
];

export interface Step {
  title: MessageKey;
  /** Description key, or null when admissions has not supplied the text. */
  desc: MessageKey | null;
  /** ISO date, or null when not announced. Never guess. */
  date: string | null;
  tone: Tone;
}
export const steps: Step[] = [
  { title: "steps.1", desc: "steps.1Desc", date: null, tone: "purple" },
  { title: "steps.2", desc: null, date: null, tone: "ink" },
  { title: "steps.3", desc: null, date: null, tone: "olive" },
  { title: "steps.4", desc: null, date: null, tone: "warm" },
];

/** Registration window for the persistent call to action (D7). Both null until admissions confirms the dates. */
export const registration: { opens: string | null; closes: string | null } = { opens: null, closes: null };

export const proofFacts: { label: MessageKey; value: string | null }[] = [
  { label: "proof.duration", value: null },
  { label: "proof.pay", value: null },
  { label: "proof.service", value: null },
];

export const stories: { tone: Tone }[] = [
  { tone: "purple" },
  { tone: "ink" },
  { tone: "olive" },
  { tone: "warm" },
];

/** Sample entries so the layout can be judged; real news comes from the CMS. */
export const sampleNews: { date: string; title: { lt: string; en: string }; tone: Tone }[] = [
  {
    date: "2026-12-02",
    title: {
      lt: "Pavyzdinė naujienos antraštė, kuri užima dvi eilutes ir nenukerpama",
      en: "Sample news headline that runs to two lines and is never cut off",
    },
    tone: "warm",
  },
  {
    date: "2026-12-01",
    title: { lt: "Trumpa pavyzdinė antraštė", en: "A short sample headline" },
    tone: "purple",
  },
  {
    date: "2026-11-28",
    title: {
      lt: "Ilgesnė pavyzdinė antraštė, kad pamatytume, kaip tekstas laužomas",
      en: "A longer sample headline to show how the text wraps",
    },
    tone: "olive",
  },
];
