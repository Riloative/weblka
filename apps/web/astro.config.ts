import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import type { AstroIntegration } from "astro";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { securityTxt } from "./src/lib/security-txt";

const SITE = process.env.SITE_URL || "https://www.lka.lt";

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

/** Publishes /.well-known/security.txt when SECURITY_CONTACT is set (docs/security.md). */
const securityFile: AstroIntegration = {
  name: "security-txt",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const text = securityTxt(process.env.SECURITY_CONTACT, SITE, new Date());
      if (text === null) return;
      const folder = fileURLToPath(new URL(".well-known/", dir));
      mkdirSync(folder, { recursive: true });
      writeFileSync(`${folder}security.txt`, text);
    },
  },
};

// Static-first: the public site is pre-rendered files only (docs/stack-proposal.md).
export default defineConfig({
  // A staging copy sets SITE_URL so canonical links, the sitemap and feeds point at itself.
  site: SITE,
  output: "static",
  trailingSlash: "always",
  i18n: {
    locales: ["lt", "en"],
    defaultLocale: "lt",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({ i18n: { defaultLocale: "lt", locales: { lt: "lt-LT", en: "en-GB" } } }),
    cmsFiles,
    securityFile,
  ],
  // No inline <style> blocks, so the content security policy can allow our own stylesheets only (docs/security.md).
  build: { inlineStylesheets: "never" },
  vite: {
    // The default CSS minifier (Lightning CSS) folds `animation-timeline` into the `animation` shorthand,
    // which browsers do not support, and that silently breaks every scroll-driven animation. esbuild leaves it alone.
    // assetsInlineLimit 0: scripts are always separate files, never inlined into pages (content security policy).
    build: { cssMinify: "esbuild", assetsInlineLimit: 0 },
  },
});
