import type { APIRoute } from "astro";
import { newsFeed } from "../../../lib/feed";

export const GET: APIRoute = ({ site }) =>
  new Response(newsFeed("en", site ?? new URL("https://www.lka.lt")), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
