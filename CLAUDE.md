# CLAUDE.md — weblka (new lka.lt)

New public website for Generolo Jono Žemaičio Lietuvos karo akademija (LKA), replacing https://www.lka.lt/.

## Current phase
**Design is final: K1 „Kino“ (D21).** Stack (D13) and sitemap (D14) approved. **Built so far** (`apps/web`, 55 pages): every route in the route table has a page in the K1 design: home, admissions, study programme, news and events (sample content, `noindex`), the 13 institutional (Resolution 480) sections, section hubs, contacts, site index, accessibility statement, easy-to-read, sign language, cookies, search (Pagefind) and RSS feeds. Most bodies are gap markers awaiting real content. `apps/forms` (forms API, `docs/forms.md`) and `apps/cms` (Payload CMS, `docs/cms.md`) are built and tested; the website reads published news, events, videos, page texts, images and documents from the CMS (`src/lib/cms.ts`, `src/data/cms-content.ts`). `apps/builder` and `deploy/` (compose stack, Caddy, Authelia sign-in gate; `docs/deployment.md`) are built and tested on a throwaway stack, not installed anywhere. Contact form (contacts page; off until a key and retention period are configured) and service rating (services page) are built. Hardening is done (`docs/security.md`): full CSP, security.txt, read-only containers. Redirects cover the old site's page addresses by list and old news and event addresses by pattern; old document addresses by folder (a `/uploads/…/*` line); galleries and pictures are not covered yet, and addresses containing a person's name are never added (`docs/redirects.md`). The go-live list is `docs/launch-checklist.md`. Visitor statistics (Umami, `docs/analytics.md`) are built but off until configured; monitoring checks exist (`docs/monitoring.md`) but alert nobody yet. Next: content migration (`docs/migration.md`): the old site was crawled with `tools/crawl-old-site.py` and `tools/extract-old-site.py` turns the saved pages into structured content; old news and events are imported as drafts with `tools/make-cms-import.py` and `deploy/scripts/import-content.sh`; pictures and documents are loaded from the crawl folder with the same script and `--files` (built and tried with stand-in files; the real files are not downloaded yet); photo galleries are not brought over (owner, 2026-12-10). Crawl output never goes into Git.
Read first:
- `docs/decisions.md`: decision log (newest first)
- `docs/discovery.md`: facts, owner decisions, open items
- `docs/stack-proposal.md`, `docs/sitemap.md`
- `docs/compliance-480.md`: the legal checklist for public-sector sites (Resolution 480)
- `docs/design/README.md`: design rounds; the approved prototype is `prototypes/kinetika/k1-kino/`
- `brand/reference/`: screenshots of the current site

## Architecture
- pnpm workspace. `apps/web` is the public site: Astro, `output: "static"`, TypeScript strict (TS 6.0.x, because `astro check` lacks TS 7 support).
- `apps/web/src/lib/i18n.ts`: locales, `t()`, plural/date/number formatting, `localizePath()`. UI strings live in `src/i18n/lt.json` and `en.json`; keys must match (unit-tested).
- `apps/web/src/layouts/Base.astro`: head (canonical, hreflang), skip link, `Header` (menu button + full-screen menu), `Footer` (Resolution 480 links).
- Styles: `tokens.css` (design tokens) → `global.css` (fonts, reset, a11y) → `styles/k1/*.css` (one file per component, imported in order in `Base.astro`).
- `src/lib/routes.ts`: every page's LT and EN path. Always link with `href(routeId, locale)`; never hand-write paths. Add new pages here first.
- `src/components/page/*`: inner-page building blocks. `src/components/pages/*`: whole pages shared by both languages; `src/pages/**` files are thin wrappers that pick the locale.
- Text pages adapted from the old site: add the route (`routes.ts`, `route-labels.ts`, both i18n files), a `kind: "article"` entry with its `parent` in `src/data/pages.ts`, and `src/content/pages/<route>.json` (format in `src/data/content.ts`). No named people, no links to the old site, no pictures or documents yet. The Resolution 480 sections take the same JSON file (named after the `inst…` route) with no other registration.
- Simple pages (hubs, contacts, legal pages, search) are entries in `src/data/pages.ts`, rendered by `GenericPage.astro` via the catch-all routes; menu/index labels come from `src/lib/route-labels.ts`.
- `pnpm build` runs `astro build` and then Pagefind, which writes the search index to `dist/pagefind/`.
- Content-generated pages (news articles) pass `paths` to `Base.astro`; route-table pages pass only `route`.
- Every new page is checked automatically by `tests/e2e/all-pages.spec.ts`. Its `NOT_BUILT_YET` list is empty: every internal link must resolve.
- `src/components/home/*`: home page sections. `src/data/home.ts`: typed stand-in for CMS content; `null` = fact not supplied → render `Gap`.
- CSS is minified with **esbuild**, not Lightning CSS (which breaks `animation-timeline`). Do not change this without re-running the pinned-steps test.
- `apps/forms`: Hono service for registration, newsletter, contact form and service rating (`docs/forms.md`). `createApp(deps)` in `src/app.ts` is pure and tested with an in-memory store; `src/server.ts` wires PostgreSQL and SMTP. It must never log or email personal data, and its database role must keep zero table rights (`sql/001_init.sql`).
- The website's forms are enhanced by `apps/web/src/scripts/forms.ts`; forms are marked with `data-form` and include `FormStatus.astro`.
- `apps/cms`: Payload 3 + PostgreSQL (schema `cms`). The text editor (tables, Word paste) is `src/editor/`; a node type the editor can store shows on the website only once `apps/web/src/lib/richtext.ts` renders it. Roles and access in `src/access/roles.ts`; the publish rule in `src/hooks/publishing.ts` (read its comment before touching it). After changing any collection: `pnpm --filter @weblka/cms generate`, then `payload migrate:create`, and commit both. `src/payload-types.ts`, `src/migrations/` and `src/app/(payload)/` are generated: do not edit by hand.
- A document is shown on a page when its `page` field holds the page's Lithuanian address and `listed` is ticked (approvers only); `PageDocuments.astro` renders the list. Stories and events have `image` plus `gallery` (`Gallery.astro`).
- CMS files are downloaded into `apps/web/public/cms-media|cms-docs` (gitignored) and copied to `dist` by the `cmsFiles` integration in `astro.config.ts`.
- The website reads the CMS only at build time, in `apps/web/src/lib/cms.ts`, and only when `CMS_URL` and `CMS_API_KEY` are set. CMS rich text must go through `src/lib/richtext.ts` (allowlist, escapes everything); never `set:html` anything else.
- `apps/builder`: receives the CMS publish hook, builds into `/srv/site/releases/<id>`, checks, switches the `current` link. The site is generated in `apps/web/.release-work` first because Astro cannot move files across disks.
- Visitor statistics: everything that leaves the browser is decided in `apps/web/src/lib/analytics.ts`; do not send more without asking the owner. Never load Umami's own tracker script. To test: `ANALYTICS_WEBSITE_ID=00000000-0000-4000-8000-000000000001 pnpm build && pnpm e2e analytics csp`.
- Server health: `deploy/scripts/check.sh`; add a check there when you add a service.
- Redirects from old addresses: edit `deploy/redirects.tsv`, run `pnpm redirects`, commit both it and the generated `deploy/caddy/redirects.caddy`. Never guess an old address. Old files are redirected by folder only, never by file name.
- `deploy/`: `compose.yml`, Caddyfiles, Authelia config, `db/init.sh`. After changing anything there or in a Dockerfile run `deploy/scripts/smoke.sh` (needs Docker). Real settings live in `deploy/.env` on the server, never in Git.

## Ground rules
- **The repository is public, by owner decision D15.** Never commit secrets, server hostnames/IPs, internal URLs, admin paths, personal data, or the style book PDF.
- **Brand authority:** style book SVP-602D (summarised in `docs/discovery.md` §2). Font: Arial, self-hosted as Arimo. Colours: purple `#760038`, gold `#FDB913`, silver `#C0C0C0`, ink `#231F20`, olive `#889152`. Never use purple on dark or gold on white for text or essential UI.
- **Never invent facts** (admission requirements, dates, numbers, names). Mark copy we write as `DRAFT` for owner review.
- Resolution 480 section names (`docs/compliance-480.md`) are fixed by law: never rename them.
- **The site must work and look the same in Chrome, Edge, Safari and Firefox** (owner). `pnpm e2e` runs in five browser profiles. A CSS feature that one of them lacks needs an equivalent (see `src/scripts/scroll-effects.ts` and `styles/k1/scroll-fallback.css`, which must be kept in step with `steps.css` and `k1.css`), not a plainer fallback.
- Lithuanian is the default at `/`; English lives under `/en/` (a curated subset).
- Nothing third-party loads before consent. Self-host fonts, assets and analytics.
- **The content security policy allows no inline code.** Never add a `style` attribute, a `<style>` block, an inline `<script>` or an `on…` handler; put styles in `src/styles/` and scripts in `src/scripts/`. `tests/e2e/csp.spec.ts` enforces this. Do not loosen the policy in `deploy/caddy/web.Caddyfile` without asking the owner.
- Strip EXIF/GPS from every image. Owner-supplied photos of identifiable people stay out of Git (gitignored `_photos/`, `k1-kino-foto/`, `docs/design/_private/`) until the owner approves publishing them.
- Ask the owner about brand, content, legal, hosting and anything irreversible; decide implementation details yourself and record them in `docs/decisions.md`.

## Workflow
- Develop on the assigned feature branch; one PR per phase (foundations → components → templates → migration → hardening → launch).
- The owner loves the pinned admission section (the page holds while the 4 steps are scrolled). Keep it, built in CSS (scroll-driven + sticky), with a reduced-motion fallback.
- Design choices beyond K1: the owner wants a clearly **modern** look. For significant new choices build 2–3 coded options, take Playwright screenshots at phone, tablet and desktop widths, commit them to `docs/design/`, recommend one, and wait for the owner.

## Commands
- `pnpm install`, then `pnpm dev` (site at http://localhost:4321)
- `pnpm lint` (ESLint + Prettier), `pnpm format`, `pnpm check` (types), `pnpm test` (Vitest)
- CMS tests need one too: `CMS_TEST_DATABASE_URL=postgres://... pnpm test`. CMS dev server: `pnpm --filter @weblka/cms dev` (port 3100) with `PAYLOAD_SECRET` and `CMS_DATABASE_URL` set
- Forms database tests need a throwaway PostgreSQL: `FORMS_TEST_DATABASE_URL=postgres://... pnpm test` (skipped without it; CI provides one)
- `pnpm build`, then `pnpm e2e` (Playwright + axe against the built site, in Chrome, Firefox and WebKit; one browser: `pnpm e2e --project firefox`)
- Deployment check: `deploy/scripts/smoke.sh` (builds the images, starts the stack, checks it, removes it)
- Lighthouse budgets: `pnpm build && npx @lhci/cli@0.16.1 autorun`
- View prototypes: `python3 -m http.server 8765 -d prototypes`; rebuild Kinetika prototypes: `python3 prototypes/kinetika/build.py`
- If `pnpm preview` says a server is already running: `pnpm --filter @weblka/web exec astro preview stop`
- When scripting doc edits from the shell, never put backtick-quoted text in an unquoted heredoc: the shell runs it. Write a script file instead.
