import type { Locale } from "../lib/i18n";

type Text = Record<Locale, string>;

/** Admissions page content. Stand-in for the CMS; `null` = not supplied by LKA yet (rendered as a gap marker). */
export const admissions = {
  eyebrow: { lt: "Stojimas", en: "Admissions" } satisfies Text,
  title: { lt: "Stojantiesiems", en: "Admissions" } satisfies Text,
  // From the current lka.lt admissions page.
  lead: {
    lt: "Priėmimas į LKA prasideda nuo atrankos. Atrankoje gali dalyvauti ir vienuoliktokai.",
    en: "Admission to LKA starts with selection. Eleventh-grade students can take part too.",
  } satisfies Text,
  sections: {
    requirements: { lt: "Reikalavimai ir balai", en: "Requirements and scores" } satisfies Text,
    registration: { lt: "Registracija atrankai", en: "Registration for selection" } satisfies Text,
    faq: { lt: "Dažniausi klausimai", en: "Frequent questions" } satisfies Text,
    contacts: { lt: "Kontaktai", en: "Contacts" } satisfies Text,
  },
  registrationIntro: {
    lt: "Užsiregistruokite į įžanginį pokalbį ir atranką.",
    en: "Register for the introductory interview and selection.",
  } satisfies Text,
  // Headings exist on the current site; their text will be migrated from the CMS export (open item O6).
  requirements: [
    {
      title: { lt: "Reikalavimai stojantiesiems", en: "Requirements for applicants" } satisfies Text,
      // From the previous site's admissions page ("Kaip įstoti").
      body: {
        lt: "Įvertink, ar atitinki pagrindinius stojimo į LKA reikalavimus:",
        en: "Check whether you meet the main requirements for admission to LKA:",
      } satisfies Text,
      list: [
        { lt: "amžius – 18–30 metų (imtinai);", en: "age 18 to 30 (inclusive);" },
        { lt: "Lietuvos Respublikos pilietybė;", en: "citizenship of the Republic of Lithuania;" },
        {
          lt: "gauta medikų išvada dėl tinkamumo kariūno tarnybai;",
          en: "a medical conclusion that you are fit for cadet service;",
        },
        {
          lt: "išlaikyti privalomieji valstybiniai egzaminai – lietuvių kalbos, matematikos ir trečias pasirenkamas;",
          en: "the compulsory state examinations passed: Lithuanian, mathematics and a third of your choice;",
        },
        {
          lt: "iki konkurso pabaigos įvykdyti visi stojimo etapai.",
          en: "all admission stages completed before the competition closes.",
        },
      ] satisfies Text[],
      // The previous site contradicts itself; LKA has to say which is right.
      note: {
        lt: "ankstesnės svetainės DUK skyriuje nurodytas kitas amžius (18–28 m.): teisingą patvirtins LKA",
        en: "the previous site's FAQ gives a different age (18 to 28): LKA will confirm which is right",
      } satisfies Text,
    },
    { title: { lt: "Konkursinis balas", en: "Competitive score" } satisfies Text, body: null },
    { title: { lt: "Papildomi balai", en: "Additional points" } satisfies Text, body: null },
  ] as { title: Text; body: Text | null; list?: Text[]; note?: Text }[],
  faq: [
    {
      title: {
        lt: "Ar galiu dalyvauti atrankoje, jei mokausi 11 klasėje?",
        en: "Can I take part in selection if I am in the 11th grade?",
      } satisfies Text,
      body: {
        lt: "Taip. Atrankoje gali dalyvauti ir vienuoliktokai.",
        en: "Yes. Eleventh-grade students can take part in selection.",
      } satisfies Text,
    },
    {
      title: { lt: "Kada vyksta atranka?", en: "When does selection take place?" } satisfies Text,
      body: null,
    },
    {
      title: {
        lt: "Ką daryti, jei per dvi dienas po registracijos nesulaukiau žinutės?",
        en: "What if I hear nothing within two days of registering?",
      } satisfies Text,
      body: {
        lt: "Būtinai kreipkitės tel. +370 682 31 072 arba el. paštu lka.atranka@mil.lt.",
        en: "Please call +370 682 31 072 or write to lka.atranka@mil.lt.",
      } satisfies Text,
    },
  ] as { title: Text; body: Text | null; list?: Text[]; note?: Text }[],
  phone: "+370 682 31 072",
  phoneHref: "tel:+37068231072",
  email: "lka.atranka@mil.lt",
};
