import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Static-first: the public site is pre-rendered files only (docs/stack-proposal.md).
export default defineConfig({
  site: "https://www.lka.lt",
  output: "static",
  trailingSlash: "always",
  i18n: {
    locales: ["lt", "en"],
    defaultLocale: "lt",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ i18n: { defaultLocale: "lt", locales: { lt: "lt-LT", en: "en-GB" } } })],
  build: { inlineStylesheets: "auto" },
  vite: {
    // The default CSS minifier (Lightning CSS) folds `animation-timeline` into the `animation` shorthand,
    // which browsers do not support, and that silently breaks every scroll-driven animation. esbuild leaves it alone.
    build: { cssMinify: "esbuild" },
  },
});
