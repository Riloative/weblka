import type { CollectionConfig } from "payload";
import { isAdmin } from "../access/roles";
import { editorial, editorialAdmin } from "./shared";

/**
 * The text of the website's fixed pages. The set of pages, their addresses and their names are defined in the
 * website's route table, not here: editors fill in the content of a page, they cannot add, rename or move one.
 * The names of the institutional sections are fixed by Resolution 480 (docs/compliance-480.md).
 */
export const PAGE_ROUTES = [
  { value: "parents", label: "Tėvams" },
  { value: "stories", label: "Kariūnų ir absolventų istorijos" },
  { value: "studies", label: "Studijos" },
  { value: "soldiers", label: "Kariams ir KAM darbuotojams" },
  { value: "community", label: "Kariūnams ir darbuotojams" },
  { value: "research", label: "Mokslas" },
  { value: "about", label: "Apie LKA" },
  { value: "press", label: "Žiniasklaidai" },
  { value: "contacts", label: "Kontaktai" },
  { value: "accessibility", label: "Prieinamumo paraiška" },
  { value: "easyRead", label: "Lengvai suprantama kalba" },
  { value: "signLanguage", label: "Gestų kalba" },
  { value: "cookies", label: "Slapukai" },
  { value: "instStructure", label: "Struktūra ir kontaktinė informacija" },
  { value: "instLegal", label: "Teisinė informacija" },
  { value: "instActivities", label: "Veiklos sritys" },
  { value: "instWhistleblowers", label: "Pranešėjų apsauga" },
  { value: "instAnticorruption", label: "Korupcijos prevencija" },
  { value: "instAdministrative", label: "Administracinė informacija" },
  { value: "instServices", label: "Paslaugos" },
  { value: "instOpenData", label: "Atviri duomenys" },
  { value: "instDataProtection", label: "Asmens duomenų apsauga" },
  { value: "instLinks", label: "Nuorodos" },
  { value: "instFaq", label: "Dažniausiai užduodami klausimai" },
  { value: "instConsultation", label: "Konsultavimasis su visuomene" },
  { value: "instCareers", label: "Karjera" },
] as const;

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: { lt: "Puslapis", en: "Page" }, plural: { lt: "Puslapiai", en: "Pages" } },
  admin: { ...editorialAdmin, useAsTitle: "route", defaultColumns: ["route", "updatedAt", "_status"] },
  ...editorial,
  // Pages are a fixed set: only administrators add or remove one.
  access: { ...editorial.access, create: isAdmin, delete: isAdmin },
  fields: [
    {
      name: "route",
      type: "select",
      required: true,
      unique: true,
      index: true,
      label: { lt: "Puslapis", en: "Page" },
      options: PAGE_ROUTES.map((r) => ({ ...r })),
    },
    {
      name: "notApplicable",
      type: "checkbox",
      defaultValue: false,
      label: { lt: "Ši informacija LKA netaikoma", en: "This information does not apply to LKA" },
      admin: {
        description: {
          lt: "Privalomiems instituciniams skyriams, kurių turinio LKA neturi: skyrius lieka, rodoma pastaba.",
          en: "For mandatory institutional sections with no content at LKA: the section stays and shows a note.",
        },
      },
    },
    {
      name: "intro",
      type: "textarea",
      localized: true,
      maxLength: 600,
      label: { lt: "Įvadas", en: "Introduction" },
    },
    { name: "body", type: "richText", localized: true, label: { lt: "Turinys", en: "Content" } },
    {
      name: "reviewedAt",
      type: "date",
      label: { lt: "Paskutinį kartą peržiūrėta", en: "Last reviewed" },
      admin: {
        position: "sidebar",
        description: {
          lt: "Nutarimas Nr. 480: informacija peržiūrima ne rečiau kaip kas 3 mėnesius.",
          en: "Resolution No. 480: information is reviewed at least every 3 months.",
        },
      },
    },
  ],
};
