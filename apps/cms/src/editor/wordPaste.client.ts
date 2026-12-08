"use client";

import { createClientFeature } from "@payloadcms/richtext-lexical/client";
import { WordPastePlugin } from "./WordPastePlugin";

export const WordPasteFeatureClient = createClientFeature({
  plugins: [{ Component: WordPastePlugin, position: "normal" }],
});
