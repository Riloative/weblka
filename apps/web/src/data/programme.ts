import type { Locale } from "../lib/i18n";

type Text = Record<Locale, string>;

/** Full-time bachelor's studies. Stand-in for the CMS; `null` = not supplied by LKA yet. */
export const bachelor = {
  // The page exists in the current navigation as "full-time bachelor's studies".
  title: { lt: "Nuolatinės bakalauro studijos", en: "Full-time bachelor's studies" } satisfies Text,
  lead: {
    lt: "Universitetinis išsilavinimas ir pirmasis karininko – leitenanto – laipsnis.",
    en: "A university degree and the first officer rank of lieutenant.",
  } satisfies Text,
  // From the current home page ("Apie LKA").
  about: {
    lt: "Generolo Jono Žemaičio Lietuvos karo akademija yra vienintelė aukštoji mokykla Lietuvoje, kuri rengia karininkus lyderius, pasirengusius vadovauti Lietuvos kariuomenės padaliniams karo ir taikos metu.",
    en: "The General Jonas Žemaitis Military Academy of Lithuania is the only higher-education institution in Lithuania that trains officers to lead Lithuanian Armed Forces units in war and peace.",
  } satisfies Text,
  // Both programmes: 4 years, 210 ECTS (previous site, programme pages; LKA to confirm).
  duration: { lt: "4 metai", en: "4 years" } as Text | null,
  credits: { lt: "210 ECTS", en: "210 ECTS" } as Text | null,
  language: null as Text | null,
  /** Programme list and subject groups: to be migrated from "Studijų programos" and "Ką studijuosi" (O6). */
  modules: [null, null, null, null] as (Text | null)[],
  career: null as Text | null,
  faq: [
    { title: { lt: "Ar studijos mokamos?", en: "Are the studies fee-paying?" } satisfies Text, body: null },
    {
      title: {
        lt: "Ar studijų metu gausiu atlyginimą?",
        en: "Will I be paid during my studies?",
      } satisfies Text,
      body: null,
    },
  ] as { title: Text; body: Text | null }[],
};
