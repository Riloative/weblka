import path from "node:path";
import type { CollectionConfig } from "payload";
import { canPublish, isPublisher, isWriter, readAssets } from "../access/roles";
import { rebuildAfterChange, rebuildAfterDelete } from "../hooks/rebuild";

/** A page of the website, written as its Lithuanian address: "/administracine-informacija/". */
export const PAGE_ADDRESS = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/;

/**
 * PDF files linked from pages (orders, reports, forms). Nothing else is accepted.
 * A document reaches the website in two ways: an editor places it in the text of a story or page, or it is listed
 * on a page of the site ("page" + "listed"). Listing is publishing, so only those who may publish can tick it.
 */
export const Documents: CollectionConfig = {
  slug: "documents",
  labels: { singular: { lt: "Dokumentas", en: "Document" }, plural: { lt: "Dokumentai", en: "Documents" } },
  admin: { useAsTitle: "title", defaultColumns: ["title", "page", "group", "listed", "updatedAt"] },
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
      name: "page",
      type: "text",
      index: true,
      label: { lt: "Rodyti puslapyje (adresas)", en: "Show on page (address)" },
      validate: (value: unknown) =>
        value === null ||
        value === undefined ||
        value === "" ||
        (typeof value === "string" && PAGE_ADDRESS.test(value))
          ? true
          : "Įrašykite puslapio adresą lietuviškoje svetainės dalyje, pvz., /administracine-informacija/",
      admin: {
        description: {
          lt: "Puslapio adresas lietuviškoje svetainės dalyje, pvz., /administracine-informacija/. Dokumentas bus rodomas to puslapio skyriuje „Dokumentai“. Palikite tuščią, jei dokumentą dedate tik į tekstą.",
          en: "The page's address in the Lithuanian part of the site, e.g. /administracine-informacija/. The document is shown in that page's “Documents” section. Leave empty when the document is only placed in a text.",
        },
      },
    },
    {
      name: "group",
      type: "text",
      localized: true,
      label: { lt: "Grupė (paantraštė)", en: "Group (subheading)" },
      admin: {
        description: {
          lt: "Neprivaloma. Dokumentai su ta pačia grupe puslapyje rodomi po viena paantrašte, pvz., „2026 m.“",
          en: "Optional. Documents with the same group are shown under one subheading on the page, e.g. “2026”.",
        },
      },
    },
    {
      name: "listed",
      type: "checkbox",
      defaultValue: false,
      label: { lt: "Paskelbtas puslapyje", en: "Published on the page" },
      access: { create: ({ req }) => canPublish(req), update: ({ req }) => canPublish(req) },
      admin: {
        description: {
          lt: "Pažymi tvirtintojas arba administratorius, patikrinęs dokumentą. Nepažymėtas dokumentas puslapio sąraše nerodomas.",
          en: "Ticked by an approver or administrator after checking the document. Until then it is not shown in the page's list.",
        },
      },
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
