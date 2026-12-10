import {
  createServerFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  lexicalEditor,
  TextStateFeature,
} from "@payloadcms/richtext-lexical";

/** Keeps the structure of text pasted from Microsoft Word (lists, table header rows, indents). See wordHtml.ts. */
const WordPasteFeature = createServerFeature({
  feature: { ClientFeature: "@/editor/wordPaste.client#WordPasteFeatureClient" },
  key: "wordPaste",
});

/**
 * The only colours an editor can give to text: the style book's colours, in the combinations that stay readable
 * on the website's dark background (no purple or ink text on dark). The editor stores only the name ("gold");
 * the website turns it into a class in apps/web/src/lib/richtext.ts (keep the two lists in step) and the real
 * colours live in its stylesheet. The dark background of the text colours here only imitates the website.
 */
const SITE_BACKGROUND = "#0e0c0d";
export const brandColours = {
  gold: { label: "Auksinis tekstas", css: { color: "#fdb913", "background-color": SITE_BACKGROUND } },
  silver: { label: "Sidabrinis tekstas", css: { color: "#c0c0c0", "background-color": SITE_BACKGROUND } },
  olive: {
    label: "Alyvuogių žalias tekstas",
    css: { color: "#889152", "background-color": SITE_BACKGROUND },
  },
  "mark-gold": { label: "Auksinis žymeklis", css: { "background-color": "#fdb913", color: "#231f20" } },
  "mark-purple": { label: "Purpurinis žymeklis", css: { "background-color": "#760038", color: "#ffffff" } },
};

/**
 * The text editor used by every rich text field.
 * The defaults already keep bold, italic, underline, strikethrough, sub- and superscript, headings, alignment,
 * indents, lists, links, quotes and uploads. Added here: a toolbar that stays in view, tables, Word paste and the brand colours.
 * Whatever the editor stores, the website shows only what apps/web/src/lib/richtext.ts allows.
 */
export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    FixedToolbarFeature(),
    EXPERIMENTAL_TableFeature(),
    WordPasteFeature(),
    TextStateFeature({ state: { color: brandColours } }),
  ],
});
