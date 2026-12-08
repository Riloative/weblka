import {
  createServerFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  lexicalEditor,
} from "@payloadcms/richtext-lexical";

/** Keeps the structure of text pasted from Microsoft Word (lists, table header rows, indents). See wordHtml.ts. */
const WordPasteFeature = createServerFeature({
  feature: { ClientFeature: "@/editor/wordPaste.client#WordPasteFeatureClient" },
  key: "wordPaste",
});

/**
 * The text editor used by every rich text field.
 * The defaults already keep bold, italic, underline, strikethrough, sub- and superscript, headings, alignment,
 * indents, lists, links, quotes and uploads. Added here: a toolbar that stays in view, tables, and Word paste.
 * Whatever the editor stores, the website shows only what apps/web/src/lib/richtext.ts allows.
 */
export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    FixedToolbarFeature(),
    EXPERIMENTAL_TableFeature(),
    WordPasteFeature(),
  ],
});
