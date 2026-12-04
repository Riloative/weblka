import { enPath, ltPath, news } from "../data/news";
import { t, type Locale } from "./i18n";

const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** RSS 2.0 feed of the news in one language (Resolution 480, p. 9: a way to follow news without visiting). */
export function newsFeed(locale: Locale, site: URL): string {
  const items = news
    .filter((n) => locale === "lt" || n.en)
    .map((n) => {
      const path = locale === "lt" ? ltPath(n) : `/en${enPath(n)}`;
      const url = new URL(path, site).href;
      const title = locale === "lt" ? n.title : (n.en?.title ?? n.title);
      const lead = locale === "lt" ? n.lead : (n.en?.lead ?? n.lead);
      return `    <item>
      <title>${esc(title)}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${new Date(`${n.date}T09:00:00+02:00`).toUTCString()}</pubDate>
      <description>${esc(lead)}</description>
    </item>`;
    });
  const home = new URL(locale === "lt" ? "/naujienos/" : "/en/news/", site).href;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(`${t(locale, "news.title")} – ${t(locale, "site.name")}`)}</title>
    <link>${esc(home)}</link>
    <description>${esc(t(locale, "site.description"))}</description>
    <language>${locale}</language>
${items.join("\n")}
  </channel>
</rss>
`;
}
