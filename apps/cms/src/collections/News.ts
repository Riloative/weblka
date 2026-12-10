import type { CollectionConfig } from "payload";
import { editorial, editorialAdmin, slugField } from "./shared";

export const NEWS_CATEGORIES = [
  "studies",
  "research",
  "events",
  "academy",
  "sport",
  "international",
] as const;

/**
 * News. Lithuanian is required; English is a curated selection (D10): a story appears on the English site only
 * when its English title is filled in.
 */
export const News: CollectionConfig = {
  slug: "news",
  labels: { singular: { lt: "Naujiena", en: "News story" }, plural: { lt: "Naujienos", en: "News" } },
  admin: { ...editorialAdmin, useAsTitle: "title", defaultColumns: ["title", "publishedAt", "_status"] },
  defaultSort: "-publishedAt",
  ...editorial,
  fields: [
    {
      name: "title",
      type: "text",
      localized: true,
      required: true,
      label: { lt: "Antraštė", en: "Headline" },
    },
    slugField("title", { localized: true }),
    {
      name: "publishedAt",
      type: "date",
      required: true,
      defaultValue: () => new Date().toISOString(),
      label: { lt: "Data", en: "Date" },
      admin: { position: "sidebar", date: { pickerAppearance: "dayAndTime" } },
    },
    {
      name: "category",
      type: "select",
      required: true,
      defaultValue: "academy",
      label: { lt: "Kategorija", en: "Category" },
      admin: { position: "sidebar" },
      options: [
        { value: "studies", label: { lt: "Studijos", en: "Studies" } },
        { value: "research", label: { lt: "Mokslas", en: "Research" } },
        { value: "events", label: { lt: "Renginiai", en: "Events" } },
        { value: "academy", label: { lt: "Akademija", en: "Academy" } },
        { value: "sport", label: { lt: "Sportas", en: "Sport" } },
        { value: "international", label: { lt: "Tarptautinis bendradarbiavimas", en: "International" } },
      ] satisfies { value: (typeof NEWS_CATEGORIES)[number]; label: Record<string, string> }[],
    },
    {
      name: "lead",
      type: "textarea",
      localized: true,
      required: true,
      maxLength: 400,
      label: { lt: "Įvadas", en: "Introduction" },
      admin: {
        description: {
          lt: "Vienas ar du sakiniai. Rodomas sąrašuose ir paieškoje.",
          en: "One or two sentences. Shown in lists and search.",
        },
      },
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      label: { lt: "Pagrindinė nuotrauka", en: "Main image" },
    },
    {
      name: "gallery",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      maxRows: 60,
      label: { lt: "Daugiau nuotraukų (galerija po tekstu)", en: "More images (gallery below the text)" },
    },
    { name: "body", type: "richText", localized: true, label: { lt: "Tekstas", en: "Text" } },
  ],
};
