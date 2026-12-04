import path from "node:path";
import type { CollectionConfig } from "payload";
import { isPublisher, isWriter, readAssets } from "../access/roles";
import { rebuildAfterChange, rebuildAfterDelete } from "../hooks/rebuild";

/** PDF files linked from pages (orders, reports, forms). Nothing else is accepted. */
export const Documents: CollectionConfig = {
  slug: "documents",
  labels: { singular: { lt: "Dokumentas", en: "Document" }, plural: { lt: "Dokumentai", en: "Documents" } },
  admin: { useAsTitle: "title" },
  access: { read: readAssets, create: isWriter, update: isWriter, delete: isPublisher },
  hooks: { afterChange: [rebuildAfterChange], afterDelete: [rebuildAfterDelete] },
  upload: {
    staticDir: process.env.CMS_DOCUMENTS_DIR ?? path.resolve(process.cwd(), "documents"),
    mimeTypes: ["application/pdf"],
  },
  fields: [
    {
      name: "title",
      type: "text",
      localized: true,
      required: true,
      label: { lt: "Pavadinimas", en: "Title" },
    },
    {
      name: "accessible",
      type: "checkbox",
      defaultValue: false,
      label: {
        lt: "Dokumentas prieinamas (žymėtas PDF, tekstas ne paveikslėlis)",
        en: "The document is accessible (tagged PDF, text is not an image)",
      },
    },
  ],
};
