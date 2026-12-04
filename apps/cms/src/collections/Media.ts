import path from "node:path";
import type { CollectionConfig } from "payload";
import { isPublisher, isWriter, readAssets } from "../access/roles";
import { rebuildAfterChange, rebuildAfterDelete } from "../hooks/rebuild";

/**
 * Images. Every upload is re-encoded to WebP on arrival, which removes EXIF and GPS data (a test asserts this):
 * the original file as it left the camera is never stored. SVG is not accepted (it can carry scripts).
 */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: { lt: "Nuotrauka", en: "Image" }, plural: { lt: "Nuotraukos", en: "Images" } },
  access: { read: readAssets, create: isWriter, update: isWriter, delete: isPublisher },
  hooks: { afterChange: [rebuildAfterChange], afterDelete: [rebuildAfterDelete] },
  upload: {
    staticDir: process.env.CMS_MEDIA_DIR ?? path.resolve(process.cwd(), "media"),
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    formatOptions: { format: "webp", options: { quality: 86 } },
    resizeOptions: { width: 2560, height: 2560, fit: "inside", withoutEnlargement: true },
    imageSizes: [
      { name: "w480", width: 480, formatOptions: { format: "webp", options: { quality: 78 } } },
      { name: "w960", width: 960, formatOptions: { format: "webp", options: { quality: 78 } } },
      { name: "w1600", width: 1600, formatOptions: { format: "webp", options: { quality: 78 } } },
    ],
    focalPoint: true,
  },
  fields: [
    {
      name: "alt",
      type: "text",
      localized: true,
      required: true,
      label: { lt: "Alternatyvus tekstas", en: "Alternative text" },
      admin: {
        description: {
          lt: "Trumpai apibūdinkite, kas matoma nuotraukoje, neregintiems lankytojams. Nerašykite „nuotrauka“.",
          en: "Briefly describe what the image shows, for visitors who cannot see it. Do not write “photo of”.",
        },
      },
    },
    { name: "credit", type: "text", label: { lt: "Autorius / šaltinis", en: "Credit" } },
    {
      name: "peopleConsent",
      type: "checkbox",
      defaultValue: false,
      label: {
        lt: "Nuotraukoje atpažįstami žmonės, ir jų sutikimas viešinti yra gautas",
        en: "Identifiable people are shown, and their consent to publish has been obtained",
      },
    },
  ],
};
