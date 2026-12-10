import type { CollectionConfig } from "payload";
import { editorial, editorialAdmin } from "./shared";

const ID = /^[\w-]{11}$/;

/**
 * The YouTube video id from what an editor pastes: an address copied from the browser or the "Share" button
 * (watch?v=…, youtu.be/…, /embed/…, /shorts/…, /live/…) or the id itself. Null when it is none of these.
 * Only YouTube is accepted: the website's security policy allows no other player (docs/security.md).
 */
export function youtubeId(input: string): string | null {
  const text = input.trim();
  if (ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, first, second] = url.pathname.split("/");
    id =
      first === "watch"
        ? url.searchParams.get("v")
        : ["embed", "shorts", "live", "v"].includes(first ?? "")
          ? second
          : null;
  }
  return id && ID.test(id) ? id : null;
}

/** Videos for the website's Videoteka. The video itself stays on YouTube; this is its title, year and id. */
export const Videos: CollectionConfig = {
  slug: "videos",
  labels: { singular: { lt: "Vaizdo įrašas", en: "Video" }, plural: { lt: "Vaizdo įrašai", en: "Videos" } },
  admin: { ...editorialAdmin, useAsTitle: "title", defaultColumns: ["title", "year", "_status"] },
  defaultSort: "-createdAt",
  ...editorial,
  fields: [
    {
      name: "title",
      type: "text",
      localized: true,
      required: true,
      label: { lt: "Pavadinimas", en: "Title" },
    },
    {
      name: "youtube",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: { lt: "„YouTube“ nuoroda", en: "YouTube link" },
      admin: {
        description: {
          lt: "Įklijuokite įrašo adresą iš „YouTube“ (pvz., https://www.youtube.com/watch?v=…). Išsaugant lieka tik įrašo kodas.",
          en: "Paste the video's address from YouTube (e.g. https://www.youtube.com/watch?v=…). Only the video's id is kept.",
        },
      },
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === "string" ? (youtubeId(value) ?? value.trim()) : value),
        ],
      },
      validate: (value: unknown) =>
        typeof value === "string" && ID.test(value) ? true : "This is not the address of a YouTube video",
    },
    {
      name: "year",
      type: "number",
      required: true,
      min: 1990,
      max: 2100,
      defaultValue: () => new Date().getFullYear(),
      label: { lt: "Metai", en: "Year" },
      admin: {
        step: 1,
        description: {
          lt: "Svetainėje įrašai grupuojami pagal metus; tų pačių metų naujausiai įkelti rodomi pirmi.",
          en: "The website groups videos by year; within a year the most recently added come first.",
        },
      },
      validate: (value: unknown) =>
        typeof value === "number" && Number.isInteger(value) && value >= 1990 && value <= 2100
          ? true
          : "A year between 1990 and 2100",
    },
  ],
};
