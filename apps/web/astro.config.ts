import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import type { AstroIntegration } from "astro";
import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Files fetched from the CMS during the build (src/lib/cms.ts) land in public/, which Astro has already copied
 * by then. Copy them into the finished site, replacing whatever an earlier build left there.
 */
const cmsFiles: AstroIntegration = {
  name: "cms-files",
  hooks: {
    "astro:build:done": ({ dir }) => {
      for (const name of ["cms-media", "cms-docs"]) {
        const from = fileURLToPath(new URL(`./public/${name}`, import.meta.url));
        const to = fileURLToPath(new URL(name, dir));
        rmSync(to, { recursive: true, force: true });
        if (existsSync(from)) cpSync(from, to, { recursive: true });
      }
    },
  },
};

// Static-first: the public site is pre-rendered files only (docs/stack-proposal.md).
export default defineConfig({
  // A staging copy sets SITE_URL so canonical links, the sitemap and feeds point at itself.
  site: process.env.SITE_URL || "https://www.lka.lt",
  output: "static",
  trailingSlash: "always",
  i18n: {
    locales: ["lt", "en"],
    defaultLocale: "lt",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ i18n: { defaultLocale: "lt", locales: { lt: "lt-LT", en: "en-GB" } } }), cmsFiles],
  build: { inlineStylesheets: "auto" },
  vite: {
    // The default CSS minifier (Lightning CSS) folds `animation-timeline` into the `animation` shorthand,
    // which browsers do not support, and that silently breaks every scroll-driven animation. esbuild leaves it alone.
    build: { cssMinify: "esbuild" },
  },
});
