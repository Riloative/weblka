import type { CollectionConfig, Field } from "payload";
import { isPublisher, isWriter, isEditor, readContent } from "../access/roles";
import { guardLiveStatus, rememberLiveStatus } from "../hooks/publishing";
import { rebuildAfterChange, rebuildAfterDelete } from "../hooks/rebuild";

/** Lithuanian letters to ASCII, then the usual slug rules. Editors may overwrite the result before first publish. */
export function slugify(text: string): string {
  const map: Record<string, string> = {
    ą: "a",
    č: "c",
    ę: "e",
    ė: "e",
    į: "i",
    š: "s",
    ų: "u",
    ū: "u",
    ž: "z",
  };
  return text
    .toLowerCase()
    .replace(/[ąčęėįšųūž]/g, (c) => map[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Admin screen parts shared by the editorial collections: the publish button is hidden from those who cannot publish. */
export const editorialAdmin = {
  components: { edit: { PublishButton: "/components/PublishForPublishers#PublishForPublishers" } },
} as const;

/** Drafts, autosave, version history and scheduled publishing for every editorial collection. */
export const editorial: Pick<CollectionConfig, "access" | "hooks" | "versions"> = {
  access: {
    read: readContent,
    create: isWriter,
    update: isEditor,
    delete: isPublisher,
    readVersions: isEditor,
  },
  hooks: {
    beforeChange: [rememberLiveStatus],
    afterChange: [guardLiveStatus, rebuildAfterChange],
    afterDelete: [rebuildAfterDelete],
  },
  versions: { drafts: { autosave: { interval: 2000 }, schedulePublish: true }, maxPerDoc: 50 },
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** A URL slug. `from` names the field it is generated from when left empty. */
export const slugField = (from: string, opts: { localized?: boolean; required?: boolean } = {}): Field => ({
  name: "slug",
  type: "text",
  index: true,
  localized: opts.localized ?? false,
  required: opts.required ?? false,
  label: { lt: "Adreso dalis (slug)", en: "URL slug" },
  admin: {
    position: "sidebar",
    description: {
      lt: "Tik mažosios lotyniškos raidės, skaičiai ir brūkšneliai. Palikus tuščią, sukuriama iš antraštės. Paskelbus nekeiskite: nutrūks nuorodos.",
      en: "Lowercase Latin letters, digits and hyphens only. Left empty, it is made from the title. Do not change after publishing: links will break.",
    },
  },
  hooks: {
    beforeValidate: [
      ({ value, siblingData }) => {
        if (typeof value === "string" && value.trim() !== "") return value.trim();
        const source = (siblingData as Record<string, unknown>)[from];
        return typeof source === "string" && source.trim() !== "" ? slugify(source) : value;
      },
    ],
  },
  validate: (value: unknown) =>
    value === null || value === undefined || value === "" || (typeof value === "string" && SLUG.test(value))
      ? true
      : "Use lowercase Latin letters, digits and hyphens only",
});
