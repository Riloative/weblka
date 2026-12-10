"use client";

import {
  $getSelection,
  $insertNodes,
  COMMAND_PRIORITY_HIGH,
  PASTE_COMMAND,
} from "@payloadcms/richtext-lexical/lexical";
import { $generateNodesFromDOM } from "@payloadcms/richtext-lexical/lexical/html";
import { useLexicalComposerContext } from "@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext";
import { useEffect } from "react";
import { isWordHtml, tidyWordDocument } from "./wordHtml";

/** Takes over a paste that comes from Word; every other paste is left to the editor. */
export function WordPastePlugin(): null {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      editor.registerCommand(
        PASTE_COMMAND,
        (event) => {
          const html =
            event instanceof ClipboardEvent ? event.clipboardData?.getData("text/html") : undefined;
          if (!html || !isWordHtml(html)) return false;
          const doc = new DOMParser().parseFromString(html, "text/html");
          tidyWordDocument(doc);
          event.preventDefault();
          editor.update(() => {
            if (!$getSelection()) return;
            $insertNodes($generateNodesFromDOM(editor, doc));
          });
          return true;
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  );
  return null;
}
