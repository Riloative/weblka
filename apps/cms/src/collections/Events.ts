import type { CollectionConfig } from "payload";
import { editorial, slugField } from "./shared";

export const Events: CollectionConfig = {
  slug: "events",
  labels: { singular: { lt: "Renginys", en: "Event" }, plural: { lt: "Renginiai", en: "Events" } },
  admin: { useAsTitle: "title", defaultColumns: ["title", "startsAt", "_status"] },
  defaultSort: "startsAt",
  ...editorial,
  fields: [
    {
      name: "title",
      type: "text",
      localized: true,
      required: true,
      label: { lt: "Pavadinimas", en: "Title" },
    },
    slugField("title", { localized: true }),
    {
      type: "row",
      fields: [
        {
          name: "startsAt",
          type: "date",
          required: true,
          label: { lt: "Pradžia", en: "Starts" },
          admin: { date: { pickerAppearance: "dayAndTime" } },
        },
        {
          name: "endsAt",
          type: "date",
          label: { lt: "Pabaiga", en: "Ends" },
          admin: { date: { pickerAppearance: "dayAndTime" } },
          validate: (value: unknown, { siblingData }: { siblingData: unknown }) => {
            const start = (siblingData as { startsAt?: string }).startsAt;
            return !value || !start || new Date(value as string) >= new Date(start)
              ? true
              : "The end cannot be before the start";
          },
        },
      ],
    },
    { name: "location", type: "text", localized: true, label: { lt: "Vieta", en: "Location" } },
    {
      name: "summary",
      type: "textarea",
      localized: true,
      maxLength: 400,
      label: { lt: "Trumpas aprašymas", en: "Summary" },
    },
    { name: "image", type: "upload", relationTo: "media", label: { lt: "Nuotrauka", en: "Image" } },
    { name: "body", type: "richText", localized: true, label: { lt: "Aprašymas", en: "Description" } },
  ],
};
