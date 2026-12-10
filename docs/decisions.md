# Decision log

Newest first. Owner decisions are marked **[owner]**; implementation decisions made by the developer are marked **[impl]**. Details for discovery decisions are in `docs/discovery.md` §3.

## 2026-12-10 — Photo galleries, old photos, age limit [owner]

- **[owner]** The old site's photo galleries (217 galleries, 7,842 pictures) are **not brought over**. News stories and events carry their own pictures. Old gallery addresses get no redirect (many contain a person's name).
- **[owner]** Imported news and event pictures: **the approver decides story by story**. Nothing is approved as a whole and no extra rule is added: a story with its pictures goes public only when an approver publishes it, having checked the pictures and ticked consent where people are shown.
- **[owner]** The admission age limit (18–28 on one old page, 18–30 on another) is **not settled**: the owner will check. Both pages keep their "LKA must confirm" marker.
- **[owner]** No further optional work for now (old English stories, pictures in text pages, library subscription links stay as they are) until the picture and document import has been run on the server.

## 2026-12-10 — No publish button for those who cannot publish [impl]

- **[impl]** Authors and translators no longer see "Paskelbti" on stories, events, videos and pages; approvers and administrators do. The server already refused their attempt (the publish rule is unchanged and still the only thing that enforces it); the button only produced an error. Their work is saved as a draft automatically, as before.

## 2026-12-10 — Review reminders in the CMS [impl]

- **[impl]** Resolution No. 480 (p. 15) asks that published information be reviewed at least every three months. The CMS's first screen now lists the pages whose "Paskutinį kartą peržiūrėta" date is missing, older than 90 days, or within 14 days of that, the most urgent first, each linking to the page. When nothing is due the panel is not shown.
- **[impl]** On screen and not by email: no mail server is configured, and a list people see each time they sign in needs none. It covers pages kept in the CMS; a section still shown from the repository's text has no review date to read.

## 2026-12-10 — Sample events; the CMS's Lithuanian wording [impl]

- **[impl]** A build without the CMS now shows six sample events (`apps/web/src/data/sample-events.ts`), as it already shows sample news: one upcoming, the rest past, some with English text and a gallery. Until now the events page and an event's own page were built only from CMS content, so the automated page, accessibility and security-policy tests never saw them. Sample pages are marked `noindex`; a build that reads the CMS shows none of them.
- **[impl]** The CMS's built-in Lithuanian called a draft "Projektas" and a language "Lokalė" or "vietovė" (and reported a saved draft as "Juosmuo"). These labels are replaced with "Juodraštis" and "Kalba" in `payload.config.ts`.

## 2026-12-10 — Old document addresses are redirected by folder [owner + impl]

- **[owner]** Make redirects from the old file addresses.
- **[impl]** By folder, not by file: 74 folders of the old `/uploads/` tree each lead to the new page that lists their documents. A file's own name can hold a person's name and such addresses may never enter the list; a folder rule needs no file name, and it also covers files in those folders that the crawl did not see. One folder is left out because its own name holds a person's name, and the top documents folder because it is too general.
- **[impl]** The visitor lands on the page, not on the PDF. A redirect straight to the file would break whenever an editor replaces or unlists the document.
- **[impl]** In `deploy/redirects.tsv` a folder line ends with `/*` and is allowed only inside `/uploads/`; the generator writes it as a pattern after the exact addresses. Tried on a local web server: files in a folder move, sub-folders, the folder itself and pictures do not.

## 2026-12-10 — Gallery pictures open in a viewer on the page [impl]

- **[impl]** A click on a gallery picture opens it large on the page (a modal `<dialog>`): previous and next by button or arrow keys, a counter, Escape or "Uždaryti" to close, focus back on the picture that opened it. The picture is always shown whole. Without JavaScript each picture stays a plain link to its file.
- **[impl]** The first sample story carries four plain colour tiles (`apps/web/public/sample/`) so that the gallery and viewer are built and tested in all five browser profiles without real photos (`tests/e2e/gallery.spec.ts`).
- **[impl]** The import loader, run through the server script, dropped its first argument and stopped with its usage line (found by the deployment test on 2026-12-09, fixed the same day). The deployment test now runs both import paths.

## 2026-12-09 — Pictures and documents of the old site [owner + impl]

- **[owner]** Bring over the old site's pictures and documents.
- **[impl]** The files themselves are not in the repository or in the development environment (the old site cannot be reached from there). The import therefore works from the crawl folder: `crawl-old-site.py --files-list` downloads the files where the old site is reachable, `make-cms-import.py` names each picture and document by its old address, and `cms-import.mjs --files <crawl folder>` uploads them. Tried on a throwaway CMS with stand-in files, not with the real ones.
- **[impl]** Stories and events get a new field, "Daugiau nuotraukų" (a gallery, up to 60 pictures), shown as a grid below the text; each picture opens larger (see 2026-12-10). An old story's first picture becomes its main picture and the rest its gallery, because the old site showed them the same way: as a row of pictures, not placed in the text.
- **[impl]** Alternative text: the old site described almost none of its pictures, and a description may not be invented. Imported pictures carry the story's headline and their number ("… (2 iš 7)") as a stand-in; editors replace it when reviewing. The consent box stays unticked.
- **[impl]** Documents can now be listed on a page: a document names the page's address ("Rodyti puslapyje") and, optionally, a group, and the page shows them in a "Dokumentai" section, the most recently added first. Listing is publishing, so the box "Paskelbtas puslapyje" can be ticked only by an approver or administrator; the import (an author account) cannot tick it. This is how the 609 documents of the old pages arrive: uploaded, placed, not shown until someone checks them.
- **[impl]** Left out: Word files (14; the CMS takes PDF only), documents linked as "CV" (85; a named person's), pictures inside old text pages (those pages are rewritten in the repository without pictures), and the photo galleries (still the owner's open question). Redirects from old file addresses: see 2026-12-10.
- **[impl]** Nothing the import does changes the public site: a published story gets a new draft and its published version stays as it was (the publish rule enforces this), and page documents arrive unlisted.
- **[impl]** Database migration `20261209_085146_files_import`; the CMS applies it when it starts.

## 2026-12-08 — Videos are kept in the CMS [owner + impl]

- **[owner]** Editors add videos in the CMS.
- **[impl]** A new collection "Vaizdo įrašai": title (LT, optional EN), YouTube link, year, with drafts and the same publish rule as news. The link field accepts any usual YouTube address and stores only the video's id; anything that is not a YouTube video is refused, because the website's security policy allows no other player. A video can be entered once.
- **[impl]** Order: newest year first, then the most recently added first. A year and not a date, because the old site gave no dates and none may be invented.
- **[impl]** Videoteka shows the repository list until the CMS has at least one published video, then only the CMS list. This keeps the page from going empty between the import (drafts) and approval.
- **[impl]** Database migration `20261208_143135_videos`; the CMS applies it when it starts.

## 2026-12-08 — Videos play on the page after a click [owner + impl]

- **[owner]** Videos in Videoteka play on the page after a click; the security policy may allow YouTube's player for this.
- **[impl]** The policy gains exactly `frame-src https://www.youtube-nocookie.com` (the privacy-enhanced player); nothing else is loosened. Until the click the page holds links only and nothing from YouTube loads, so the click is the visitor's choice; the page and the cookie page say so. Without JavaScript, or with a new-tab click, the link opens YouTube as before. No preview pictures (they would come from YouTube before the click).

## 2026-12-08 — Library resources page and Videoteka [impl]

- Library resources are one page under Biblioteka, not nine: a table of subscribed databases and short link lists. Subscription sign-up links that carry the academy's codes are not published (public repository, public site); the page points to the library's e-mail address instead. To confirm with the owner.
- Videoteka is a list of links to YouTube by year, kept in `apps/web/src/content/videos.json`. No embedded player: the security policy allows no frames from other sites and nothing third-party may load before consent. A click-to-load player would need the owner's agreement to widen the policy for YouTube's no-cookie address. Editors cannot add videos in the CMS yet.
- The news list page links to the events calendar and Videoteka.

## 2026-12-08 — Events page made short; each event has its own page [impl]

- The events page showed the full text of every event and became very long once the old site's events were published. Now it lists upcoming events and the three latest past events as cards (date, title, place, summary cut at three lines); all past events follow as one-line links grouped by year in fold-out sections, closed by default. The old limit of 20 past events is gone.
- Each event has its own page (`/renginiai/<address part>/`, as the sitemap D14 already planned), with event data for search engines. Imported events keep the old site's address part, so old links to them now work without a redirect; the redirect to the events list remains only for old event addresses that have no page.

## 2026-12-08 — Brand colour palette in the CMS editor [owner + impl]

- **[owner]** The editor gets a palette of brand colours.
- **[impl]** Five fixed choices, no free colour picker: gold, silver and olive text; gold highlighter with ink text; purple highlighter with white text. Purple text and ink text are left out because the site's background is dark (style book rule: no purple on dark). All five pass WCAG AA contrast on the site background (checked with axe in Chrome, Firefox and Safari engines).
- **[impl]** The CMS stores the colour's name, not a style; the website maps known names to classes (no inline styles, so the security policy is unchanged) and ignores unknown names.
- **[impl]** Colours in text pasted from Word are still not carried over; editors pick a brand colour by hand.
- **[impl]** Lithuanian labels added for two editor toolbar items that the editor ships untranslated.

## 2026-12-08 — Word formatting in the CMS; import of old news and events [owner + impl]

- **[owner]** Text pasted from Word must keep its formatting. Kept: headings, bold, italic, underline, strikethrough, sub- and superscript, alignment, indents, lists with levels, tables with merged cells, links. **Not kept: fonts, sizes and colours** (brand book typeface and colours, dark background, no inline styles under the security policy). The owner is told; this can be revisited with a fixed palette of brand colours if wanted.
- **[impl]** The editor gains tables (Payload's table feature, still marked experimental by its authors), a fixed toolbar and a Word paste handler. The website renderer stays an allowlist; alignment and indent are class names.
- **[impl]** Old news and events are imported as drafts through the CMS's own API by an "author" account, never straight into the database, so the publish rule and version history apply.
- **[impl]** Imported stories keep the old address part. One redirect pattern then covers all old story addresses and no list of story addresses (which contain people's names) has to be kept in this public repository.
- **[impl]** An event that starts at 00:00 and has no end is shown with its day only.
- **[impl]** Old English stories are not imported (20, from 2023–2024): they cannot be paired with Lithuanian stories by program.

## 2026-12-07 — Redirect list filled with the old site's page addresses [impl]

- `deploy/redirects.tsv` now holds 257 old page addresses from the crawl, each leading to the new page that carries its text or to the closest section page.
- Old staff pages whose address contains a person's name are left out: the repository is public (D15) and names stay out of it (O17). They answer "page not found", which offers search and the site index.
- News, events and galleries wait for their import, so that each leads to its own new address and not to the news list.
- Where one old page fed two new pages, the redirect goes to the page that took most of the text.

## 2026-12-07 — English subset: translated from the adapted Lithuanian pages
- **[impl]** A text page gets an English version by adding an `en` part to its JSON file and an English address in `routes.ts`; menus and section lists already show only what exists in English.
- **[impl]** The English text is translated from the adapted Lithuanian page, with the old English site used for LKA's own terms. The old English pages were not copied: several are machine translations with factual slips (for example the academy's centenary attributed to another institution). Translations are marked for LKA review like every other migrated page.
- **[impl]** In English the academy stays "LKA", as elsewhere on the new site (the old site used "MAL"); its head is "Chief of LKA", the old site's term.
- **[impl]** Cooperation content from the old site became three Lithuanian pages: Bendradarbiavimas and Parama krašto apsaugos sistemai ir visuomenei under Apie LKA, and Jaunesniųjų karininkų vadų mokymai under Studijos.

## 2026-12-07 — The legally required sections can show text kept in the repository
- **[impl]** The thirteen Resolution 480 sections (`InstitutionalPage.astro`) now show, in this order: the text an editor wrote in the CMS; otherwise the text file in `apps/web/src/content/pages/<route>.json`; otherwise the "section pending" marker. Section names are unchanged.
- **[impl]** Filled from the old site: structure and contacts, legal information, whistleblower protection, corruption prevention (twelve old pages merged into one), administrative information, personal data protection, frequently asked questions, careers. Still empty: activities, services, open data, links, public consultation (the old site has no text for them).
- **[impl]** Left out on purpose: named people and their contacts (O17), documents, job advertisements (dated, and the deadlines have passed; they belong in news), and the old site's cookie policy (it describes the old site's cookies, including Google Analytics, which this site does not use).

## 2026-12-04 — Text pages from the old site live in the repository for now
- **[owner]** Leave pictures and documents for later; keep building the site with the text already taken from the old site.
- **[impl]** New page kind "article": one JSON file per page in `apps/web/src/content/pages/`, named after its route, holding headings, paragraphs, lists, tables, fold-out sections and gap markers (`src/data/content.ts`, rendered by `components/page/ContentBlocks.astro`). A unit test refuses unknown routes, unsafe links and any link to the old site. Text an editor writes in the CMS for the same page replaces the file's text.
- **[impl]** Why files and not the CMS: the staging site builds without the CMS, pages need tables (the CMS editor has none), and each change is reviewable in Git. News and events still belong in the CMS.
- **[impl]** What goes in: institutional text, adapted (restructured, shortened, de-duplicated), facts unchanged. What stays out: named people and their contacts (O17), pictures, documents. Each page shows a marker that LKA has yet to confirm its facts; where the old site contradicts itself or is plainly out of date, the page says so instead of choosing.
- **[impl]** First pages, under Stojantiesiems: Pasiruošk atrankai ir studijoms, Kariūno gyvenimas, Tarnyba Lietuvos kariuomenėje (was a top-level item; D14). Kodėl LKA has its address and waits for its text.

## 2026-12-04 — Migration: the old site is crawled; extraction tool
- **[owner]** The owner ran the crawl from the staging server with `--ignore-robots` (the old site's `robots.txt` shuts out all crawlers; LKA owns the site). Result: 1,213 pages; figures in `docs/migration.md`.
- **[impl]** `tools/extract-old-site.py` turns the saved pages into structured content (title, date, kind, text as plain blocks, pictures, documents). It fetches nothing. Only the address list and 24 sample pages were looked at outside the staging server, to learn the layout; none of it is in Git.
- **[impl]** The old site scrambles e-mail addresses against harvesting. The tool restores them, as every visitor's browser does, because the new site needs the real contact addresses. This is not the bot challenge, which the crawler still refuses to get around.

## 2026-12-04 — Migration: adapt the old content, do not mirror it
- **[owner]** Content taken from the old site is to be **fitted to the new site**, which is the final product. The developer may restructure, rename, merge, shorten, re-order and re-present it to match the new design and current good practice, without asking about each change.
- **[impl]** What that freedom does not cover, because other rules still stand: facts are never invented or altered (dates, requirements, numbers, names); Resolution 480 section names stay as the law words them; people's details and photos wait for O17 and O8; rewritten wording goes in as a CMS draft for LKA to approve.

## 2026-12-04 — Same behaviour in every major browser; hero without the top bar
- **[owner]** The site must work and look the same in Chrome, Edge, Safari and Firefox.
- **[impl]** Cause of the difference the owner saw on staging: the scroll effects (pinned admission steps, statement that fills) use CSS scroll-driven animations, which Firefox does not have. Firefox got the plain fallback. Now a small script (`src/scripts/scroll-effects.ts`) gives Firefox the same effects by measuring scroll position and handing it to CSS (`styles/k1/scroll-fallback.css`). Browsers with native support still run pure CSS; reduced motion still switches everything off.
- **[impl]** Browser tests now run in five profiles: Chrome desktop and phone, Firefox, Safari's engine desktop and iPhone. `tests/e2e/scroll-effects.spec.ts` measures the effects in each. Edge shares Chrome's engine and is covered by it.
- **[impl]** Limit: this tests Safari's engine (WebKit) on Linux, not Safari on a real Mac or iPhone. A check on real devices stays on the launch checklist.
- **[impl]** The black band between the header and the home hero was the top "cinema" bar of the K1 design. Removed at the owner's request, and then the bottom bar too: the hero now has no bars.
- **[impl]** `deploy/scripts/rebuild-site.sh` asks for a fresh build and waits for it, for use after a code update.
- **[impl]** From the first staging install (owner's report): the search indexer (Pagefind) crashed with "illegal instruction" on a virtual machine whose CPU type was a generic one; switching the VM's CPU type to "host" fixed it. Recorded in `docs/deployment.md`.

## 2026-12-03 — Visitor statistics and monitoring
- **[impl]** Statistics use Umami 3.5.1 as approved (D9, D13), in its own container, with schema `analytics` and a role that owns nothing else. Details: `docs/analytics.md`.
- **[impl]** The site does **not** load Umami's tracker script. That script now includes error reporting and a session recorder; the site sends page views with about 20 lines of its own, so what leaves the browser is exactly what `apps/web/src/lib/analytics.ts` says: path without query string, title, referring site's name, language, screen size.
- **[impl]** The public web server shortens the visitor's address before the statistics service sees it, and exposes only `POST /api/stats`. Do Not Track and Global Privacy Control are honoured.
- **[impl]** Statistics are **off** until `ANALYTICS_WEBSITE_ID` is set; pages then contain no statistics script. The cookies page gains a DRAFT paragraph when they are on.
- **[impl]** The statistics pages sit behind the existing sign-in gate on a second port, because the Umami image cannot be served under a sub-path.
- **[open]** For the data protection officer: consent question, city-level location, retention period (no automatic deletion yet). Umami's default administrator password must be changed at first sign-in.
- **[impl]** Monitoring: health checks for every service of ours, `cli.js status` in the builder, and `deploy/scripts/check.sh` (services, site, forms, publishing, certificate, backup age, disk, failed sign-ins). Details: `docs/monitoring.md`.
- **[open]** Nobody is alerted yet: where alerts go, and a check from outside the server, are for LKA IT (O10).
- **[impl]** The new health checks showed their worth at once: the first version of the forms check asked the wrong address and reported "unhealthy". Fixed.
- **[impl]** `SMOKE_KEEP=1 deploy/scripts/smoke.sh` leaves the test stack running for a closer look.

## 2026-12-03 — Redirects, launch checklist, CMS profile pictures
- **[impl]** Redirects from old addresses are a checked list (`deploy/redirects.tsv`) turned into a web-server table (`deploy/caddy/redirects.caddy`) by `pnpm redirects`; details in `docs/redirects.md`. The check refuses anything that would hide a new page, lead off the site, lead nowhere, or chain.
- **[impl]** **The list is empty.** Old addresses come from the old site's export (O6); the live site refuses automated readers, and none were guessed. Old addresses with query strings are not supported yet; whether they are needed is unknown until the export arrives.
- **[impl]** Other names of the site (`SITE_ALIASES`, for example the bare domain) redirect to the main address with the path kept.
- **[impl]** `docs/launch-checklist.md` lists everything that must be true before go-live, with the launch-day order and the way back.
- **[impl]** The CMS admin panel asked gravatar.com for editors' profile pictures, sending a hash of each editor's email address to a third party. Switched to the built-in picture (`admin.avatar: "default"`); the panel now loads nothing from outside.
- **[impl]** Screenshots of the CMS with labelled test content: `docs/design/cms/admin/`.
- **[open]** Seen while taking them: an author is shown the button "Paskelbti pakeitimus" although the server refuses it; Payload's own Lithuanian uses "Projektas" for a draft and "Lokalė" for language; the sign-in service's pages are in English.

## 2026-12-03 — Hardening: full content security policy, security.txt, read-only containers
- **[impl]** Full CSP on the public site: `default-src 'none'`, own scripts and styles only, no `unsafe-inline`. To get there the build stopped inlining scripts and styles, and the two uses of `style` attributes (menu stagger, photo frame proportions) moved into stylesheets. One fixed inline line remains, allowed by hash. Described in `docs/security.md`.
- **[impl]** `tests/e2e/csp.spec.ts` loads every page under the policy read from the Caddyfile and fails on anything blocked; verified that it does fail under a broken policy.
- **[impl]** `Media.astro` accepts a fixed set of proportions (each needs a CSS rule) instead of any string.
- **[impl]** `security.txt` is generated at build time from `SECURITY_CONTACT` and not published without one.
- **[impl]** Read-only root file systems for the web server, internal entrance and CMS (the forms API already had one). The forms API sends `default-src 'none'` with every answer.
- **[impl]** HSTS without `includeSubDomains`/`preload`: that binds other lka.lt subdomains and is IT's decision.

## 2026-12-03 — Contact form and service rating
- **[impl]** Contact form on the contacts page (LT + EN), linked from the accessibility statement as its feedback channel. Messages are encrypted with their **own key pair**, separate from registrations, because different people read them. Like the registration key, the server holds only the public half.
- **[impl]** The contact form is **off by default**: the forms API answers "unavailable" and stores nothing until a public key and a retention period are configured (new open item O21). Starting the service with a key but no retention period is an error.
- **[impl]** Service rating on the services page: "useful / not useful", no comment field. Discovery had suggested an optional comment; it is left out because free text can carry personal data and nobody is yet named to read it (O19). Resolution 480 asks for voting and/or commenting, so voting alone meets it.
- **[impl]** Ratings are stored as counts per service per day. There is no row per vote, so there is nothing to link to a visitor and no retention question.
- **[impl]** Both reuse the existing checks (origin, rate limit, honeypot, proof of work, strict validation). The forms database role still has no table rights: two more functions, six in all.

## 2026-12-03 — Deployment: compose stack, sign-in gate, builder
- **[impl]** `deploy/compose.yml` runs seven services: public web server (Caddy), forms API, PostgreSQL, CMS, builder, sign-in service and the editors' entrance (a second Caddy). Internal services sit on networks with no route to the internet. Described in `docs/deployment.md`.
- **[impl]** Sign-in gate: **Authelia** (password + TOTP or security key) instead of Keycloak/Authentik named in the stack proposal: one small container, file-based user list, fits a handful of editors. Editors sign in twice (gate, then CMS). If LKA has an identity provider with MFA (O10), it replaces Authelia.
- **[impl]** `apps/builder`: receives the CMS's publish notice (shared secret, constant-time comparison), merges bursts of edits, builds into a new release, checks it, switches atomically, keeps five releases, rebuilds nightly at 00:05 Vilnius time. It refuses to publish sample content when the CMS is not configured.
- **[impl]** The CMS applies its own database migrations at start (`prodMigrations`); its database role gets `CREATE` on the database for that.
- **[impl]** `deploy/scripts/smoke.sh` starts the stack with throwaway secrets and checks it from outside; CI runs it instead of only building the images. Its first runs found four real faults (build output across disks, sign-in service storage rights, health check exposed through the proxy, CMS unable to migrate), all fixed.
- **[impl]** Public headers: HSTS, nosniff, referrer and permissions policies, a first part of the CSP, `X-Robots-Tag: noindex` until `SITE_ROBOTS=all` is set at launch. Full CSP stays in the hardening phase.
- **[impl]** `SITE_URL` lets a staging copy build with its own address.

## 2026-12-03 — Website reads events, page texts, images and documents from the CMS
- **[impl]** `apps/web/src/lib/cms.ts` now loads news, events and pages in one pass at build time. Without `CMS_URL` and `CMS_API_KEY` nothing changes: sample news, gap markers.
- **[impl]** Images and PDFs are copied into the static site (`/cms-media/`, `/cms-docs/`), so the public site still has no runtime link to the CMS. File names must match a strict pattern, otherwise the build fails.
- **[impl]** CMS page text replaces the placeholder body on institutional and legal pages and is added below the built-in parts on hubs and contacts. Page titles still come from the route table, so Resolution 480 names cannot be changed by an editor.
- **[impl]** Events page lists upcoming events and the 20 most recent past ones. The split happens at build time, so a nightly rebuild is required (to be done in the deployment phase).
- **[impl]** Verified against a live CMS with test content: drafts do not leak, published files carry no EXIF. Two layout faults found on screenshots (event list, image proportions) were fixed.

## 2026-12-03 — Phase 3b: CMS
- **[impl]** `apps/cms` built: Payload 3.94 on PostgreSQL (schema `cms`), admin panel in Lithuanian with English as an option. Collections: news, events, pages, media, documents, users. Full description in `docs/cms.md`; first editor guide (Lithuanian, DRAFT) in `docs/editor-guide.md`.
- **[impl]** Roles: author, translator, approver, admin, plus a non-human `builder` that reads published content with an API key. The `admissions` role from the stack proposal is dropped: registrations are no longer readable through any server (see the forms entry), so the CMS has nothing to show for it.
- **[impl]** The publish rule is enforced on the outcome, inside the database transaction: a change by someone who may not publish is rolled back if it altered the live document. The first version of this rule passed its tests for the wrong reason; a positive test (an author saving a draft over a published story) exposed it, and it was rewritten.
- **[impl]** No anonymous access, no GraphQL, no cross-origin access, cookies `SameSite=Strict`, lockout after 5 failed logins. MFA is to be enforced by a sign-in proxy (deployment phase, O10).
- **[impl]** Uploads are re-encoded to WebP on arrival, which strips EXIF and GPS (tested). SVG is refused. Documents are PDF only.
- **[impl]** Pages are a fixed set tied to the website's route table. Editors cannot add or rename pages, which protects the Resolution 480 section names.
- **[impl]** The website reads published **news** from the CMS at build time (`CMS_URL`, `CMS_API_KEY`); without them it builds sample news as before. Rich text goes through our own allowlist serializer instead of a Payload package, so the static site has no dependency on the CMS code and cannot emit markup an editor typed. A failed CMS request fails the build.
- **[impl]** English content never falls back to Lithuanian: an empty English field means there is no English version (D10).
- **[impl]** TypeScript stays at 6.0.x for the CMS too. Next.js is pinned to the version the Payload template is tested with (16.4.6).
- **[open]** Not connected to the website yet: events, page texts, images, documents. Not built: sign-in proxy, builder service, review reminders.

## 2026-12-03 — Phase 3a: forms API
- **[impl]** `apps/forms` built: a small Hono service for the registration and newsletter forms. Full description in `docs/forms.md`.
- **[impl]** Spam protection is self-hosted ALTCHA proof of work (D8), plus a honeypot, a minimum fill time, Origin and Fetch-Metadata checks, per-client rate limits and replay protection. No cookies and no session, so there is no CSRF token to steal: cross-site posts are refused by origin.
- **[impl]** Registrations are **encrypted to a public key**; the server holds no key that can read them. This goes further than the "column-level encryption" in the stack proposal: a compromise of the public service does not expose stored registrations. Cost: the private key must be kept safe by LKA; if it is lost, stored registrations are unrecoverable (new open item O20).
- **[impl]** The API's database role has no table rights; it can only call four `SECURITY DEFINER` functions (add, add, confirm, purge). Verified by integration tests against PostgreSQL.
- **[impl]** The retention period has no default. The service refuses to start without it, because it is the data controller's decision (O3).
- **[impl]** Newsletter is double opt-in. The emailed link carries the token in the URL fragment and confirmation needs a button press, so mail scanners cannot confirm for someone. Without SMTP the form answers "unavailable" and stores nothing.
- **[impl]** Both forms need JavaScript (the proof of work runs in the browser). Without it the registration form shows the admissions phone and email, and the newsletter form points to RSS.
- **[impl]** Found by the browser tests and fixed: the `hidden` attribute was overridden by the `.btn` display rule (now `[hidden] { display: none !important }`).
- **[open]** Contact form and service rating (Resolution 480) are not built yet. Email texts and form messages are DRAFT.

## 2026-12-03 — Remaining pages: hubs, legal pages, search, feeds
- **[impl]** The 17 remaining routes are built; every route in the route table now has a page (55 pages). They come from one registry, `src/data/pages.ts`, rendered by `GenericPage.astro` through catch-all routes (`src/pages/[...slug].astro`, `src/pages/en/[...slug].astro`). Kinds: hub (studies, research, about), contacts, community, events, site index, accessibility statement, easy-to-read, sign language, search, cookies, and "pending" pages (parents, stories, soldiers, press).
- **[impl]** Nothing is invented: hubs list their child pages, contacts repeat only what the current site publishes, everything else is a gap marker. The accessibility statement has the legally required structure, but its compliance status, responsible contact and dates are gap markers until an assessment is done. Easy-to-read text and the sign-language video must be produced by specialists (owner action).
- **[impl]** Search uses **Pagefind**: the index is built from the static pages after `astro build` (`pnpm build` runs both) and served as static files, so there is no search server and no third party. Results are announced in a live region; without JavaScript the page points to the site index. Only `<main>` is indexed.
- **[impl]** RSS 2.0 news feeds at `/naujienos/rss.xml` and `/en/news/rss.xml` (Resolution 480 news-following requirement). They carry sample news until migration.
- **[impl]** `NOT_BUILT_YET` in the page sweep is now empty: any dead internal link fails the build. 424 Playwright tests.
- **[open]** Before launch the search page and feeds need real content; the cookies page must be reviewed once analytics and video embedding are decided.

## 2026-12-03 — Page templates: programme, news, institutional
- **[impl]** Study programme page at `/studijos/nuolatines-bakalauro-studijos/` and `/en/studies/bachelor/`: facts, curriculum, career, how to apply, FAQ. Only the mode of study and the degree-plus-rank outcome are stated; duration, credits, language, subjects and career text are gap markers.
- **[impl]** News list (`/naujienos/`, `/en/news/`) grouped by year, and article pages at `/naujienos/[year]/[slug]/` with NewsArticle JSON-LD. Content is **sample text** from `src/data/news.ts`; these pages carry a visible notice and `noindex` until real news is migrated. English shows only stories that have an English version; an article without one sends the language switcher to the English home page.
- **[impl]** Institutional template: all 13 Resolution 480 sections are generated from the route table with their exact legal names, a compact hero, a side navigation of all sections, and an "updated" date. Bodies are gap markers until content is migrated. English exists for Services, Personal data protection and FAQ.
- **[impl]** `Base.astro` accepts `paths` for content-generated pages, overriding the route table for canonical, hreflang and the language switcher. `routes.ts` has no runtime imports so tests and tools can use it.
- **[impl]** `tests/e2e/all-pages.spec.ts` sweeps **every built page**: language, one h1, canonical, landmarks, axe (WCAG 2.2 AA), no overflow at 320 and 1440px. It also checks every internal link; pages in the route table that are not built yet sit in an explicit `NOT_BUILT_YET` list that the test forces us to shrink. It caught duplicate navigation landmark names on the institutional pages (fixed).
- **[impl]** Lighthouse budgets cover every page type. The SEO score is not asserted on `/naujienos/` while those pages are `noindex` by design.
- **[impl]** Still not built (17 routes): studies, research, about, contacts, events, search, parents, stories, soldiers, community, press, easy-to-read, sign language, site index, accessibility statement, cookies, RSS feed.

## 2026-12-03 — Route table, inner-page components, admissions page
- **[impl]** `src/lib/routes.ts` maps every page to its Lithuanian path and, where a curated English page exists or is planned (D10), its English path with an English slug (`/stojantiesiems/` ↔ `/en/admissions/`). `href()` falls back to the Lithuanian page when there is no English one; the language switcher goes to the twin page, or to the other language's home page. `Base.astro` takes a `route` id and derives canonical and hreflang from it.
- **[impl]** Inner-page components in `src/components/page/`: `PageHero`, `Breadcrumbs` (with BreadcrumbList JSON-LD), `DocSection`, `Accordion` (native `<details>`), `RegistrationForm`.
- **[impl]** Admissions page built at `/stojantiesiems/` and `/en/admissions/`: hero, pinned steps, requirements, registration form, FAQ, contacts. Content lives in `src/data/admissions.ts`; only text already on the current site is used, everything else is a gap marker.
- **[impl]** The registration form has the same six fields as today's form and posts to `/api/forms/registration/`, which does not exist yet. **It must not go live** before the forms API exists and the privacy notice is supplied by the data protection officer (O3).
- **[impl]** Many menu and footer links point to pages that are not built yet. A broken-link check will be added once the page templates exist.
- **[impl]** 82 Playwright tests; Lighthouse budgets now cover the admissions pages too.

## 2026-12-03 — Phase 2: component library (home page complete)
- **[impl]** `kinetika.css` split into 18 per-component files in `apps/web/src/styles/k1/`, same cascade order; rules used only by the rejected K2/K3 styles were dropped (39 KB → 31 KB). Verified pixel-identical on 8 before/after screenshots.
- **[impl]** Home page completed in both languages from components in `src/components/home/`: `Audiences` (poster rail), `StepsPinned`, `Proof`, `Stories`, `News`, `Newsletter`; shared `Media` (photo frame) and `Gap` (missing-fact marker).
- **[impl]** `src/data/home.ts` is the typed stand-in for CMS content. `null` means LKA has not supplied a fact; components then render a visible `Gap`, never an invented value. Registration dates, step dates and descriptions, proof facts and stories are all `null` today.
- **[impl]** **CSS minifier switched to esbuild.** Astro's default (Lightning CSS) folds `animation-timeline` into the `animation` shorthand, which browsers do not support, and that silently disabled every scroll-driven animation in the built site (pinned steps, statement fill, reveals). The prototypes never went through a minifier, so this only appeared in the real build. A Playwright test now asserts that the steps pin and slide.
- **[impl]** Poster corner numbers (01–06) removed, consistent with D20 (no numbers next to section names). Step numbers 01–04 stay: they are the order of the steps.
- **[impl]** The newsletter form posts to `/api/forms/newsletter/`, which does not exist until the forms API phase.
- **[impl]** Tests: 54 Playwright tests (heading outline, rail keyboard reach, steps as a plain list under reduced motion, steps pinned with motion, newsletter labelling, WCAG 2.2 target size) on desktop and phone in both languages.

## 2026-12-03 — K1 final; foundations phase
- **[owner] D21** **K1 „Kino“ is the final design** (menu button only, menu links without numbers, photo-led pages). Design decision 1 is closed.
- **[impl]** Foundations built in `apps/web`: Astro 7.4 static site in a pnpm workspace; design tokens (`src/styles/tokens.css`); K1 styles carried over from the approved prototype (`kinetika.css`, to be split per component in the next phase); Base layout with header, full-screen menu and footer; Lithuanian at `/` and English at `/en/` with canonical and hreflang links; home hero and statement in both languages; one static 404.
- **[impl]** **TypeScript pinned to 6.0.x**: `astro check` does not support TypeScript 7 yet (it says so itself). Revisit when Astro's TS 7 support is stable.
- **[impl]** i18n is a small in-house module (`src/lib/i18n.ts`) using `Intl.PluralRules`, `Intl.DateTimeFormat` and `Intl.NumberFormat`; no runtime library. Missing strings fall back to Lithuanian, then to the key, so gaps are visible.
- **[impl]** Fonts: Arimo Latin (20 KB) plus a Lithuanian-only subset cut with `pyftsubset` (3 KB, was 97 KB).
- **[impl]** The language switcher goes to the equivalent page, or to the other language's home page when none exists. Footer institutional links always point to the Lithuanian pages (English gets a curated subset, D10).
- **[impl]** CI (GitHub Actions): lint, type check, unit tests, build, Playwright end-to-end with axe (desktop + phone, LT + EN), Lighthouse budgets (≥ 95 in all categories, LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms, page ≤ 400 KB, zero third-party requests), gitleaks, `pnpm audit`, CodeQL, Dependabot. Actions are pinned by major version; pin to commit SHAs in the hardening phase.
- **[impl]** Local Node is 22; CI uses Node 26 LTS (`.nvmrc`). `@playwright/test` is pinned to 1.63.0.
- **[impl]** `astro preview` needs `--ignore-lock` under the Playwright web server, otherwise it exits when another preview is registered.
- **[impl]** Not in this phase: CMS, forms API, containers, CSP and security headers, `security.txt` (needs a real security contact from LKA), real photos (awaiting approval to publish), the remaining home sections and page templates.

## 2026-12-02 — Menu links without numbers
- **[owner] D20** No numbers (01–06) next to the main sections in the full-screen menu; text only. Applied to the full-screen menu in all K styles. K2/K3 top-bar numbers and the step numbers 01–04 are unchanged.

## 2026-12-02 — K1: menu button only; first real photos
- **[owner] D19** K1 keeps **only the "Meniu" button** (no menu text in the top bar). The full-screen menu now has staggered link entrance (reduced-motion safe), an X state on the button, and a registration photo card. On desktop it has three columns (big links, quick links, photo card); on phones the card sits right after the big links.
- **[owner]** Two LKA photos were supplied (a column march; a beret formation). **No video exists**, so the K1 hero is a still photo with no pause control.
- **[impl]** Photos have identifiable cadets and the repo is public (D15), so they are **kept out of Git** until the owner approves: `prototypes/kinetika/_photos/`, `prototypes/kinetika/k1-kino-foto/` (generated by `build.py` when the photos exist) and `docs/design/_private/` are gitignored. All metadata was stripped on re-encode. One photo carried camera, date, author and copyright EXIF; none had GPS. The photographer credit from that metadata is shown on the photo.
- **[impl]** Hero text over photos gets a left-to-right plus bottom scrim (stronger on phones), and the gold eyebrow gets a soft text shadow.
- **[impl]** The supplied photos are ~1200 px wide, too soft for full-screen heroes on large or 2× screens. Ask for originals ≥ 2560 px.

## 2026-12-02 — Top-bar menu visible on desktop
- **[owner feedback]** Asked why K1 had no menu items in the top bar. K1 originally hid the main menu behind "Meniu" at every size.
- **[impl]** (K1 part superseded by D19.) All K styles now show the six main sections in the top bar from 1152px (72rem). At 1152–1359px the numbers and the easy-to-read/sign-language icons move into the full menu; from 1360px everything shows. Below 1152px the "Meniu" button opens the full-screen menu, which stays available at every size. Verified as one line with no overflow at 1152–1440px.

## 2026-12-02 — Kinetika website styles (round 4)
- **[owner] D18** The owner clarified that "options of E" meant the **whole website style** in the Kinetika manner, not only the four-step section. Round 3 (E1–E3) is superseded.
- **[impl]** Round 4 built: K1 „Kino“, K2 „Tipografija“, K3 „Kontrastas“. Each is a four-page mini-site (home, admissions with form, study programme, news article) generated by `prototypes/kinetika/build.py` from shared content, on a shared foundation (`kinetika-base.css`) with one stylesheet per style. Recommendation: K2. Awaiting owner choice.
- **[impl]** Outlined text strokes in the section's text colour (`var(--text)`), so it works on both dark and light sections. K2 uppercase titles use line-height ≥ 0.92 so Lithuanian accents (Ė, Š, Ą) don't collide with the line above.

## 2026-12-02 — Direction E chosen; E variations
- **[owner] D17** Direction **E „Kinetika“** chosen. The owner especially liked the pinned admission section, where the page holds while the four steps are scrolled through. They asked for a couple of ways to take E forward.
- **[impl]** Round 3 built: E1 „Naktis“ (horizontal pinned panels), E2 „Bordo“ (stacked sticky cards), E3 „Diena ir naktis“ (pinned chapters with crossfade, plus light content sections). Recommendation: E3. Awaiting owner choice.
- **[impl]** Pinned sections use CSS scroll-driven animations and `position: sticky` only, with no JS scroll hijacking. Under reduced motion or without support they fall back to a plain list. The "register" CTA stays visible while pinned.

## 2026-12-02 — Design direction, round 2
- **[owner] D16** Round 1 (A „Tradicija“, B „Akademija“, C „Rikiuotė“) rejected: "looks very similar to what we have now… boring… need something modern". Asked for three new, modern options.
- **[impl]** Round 2 built: D „Bento“, E „Kinetika“, F „Monumentas“ (`prototypes/directions/`), with screenshots and scroll videos in `docs/design/directions-r2/`. Recommendation: D, borrowing E's sticky admission story. Awaiting owner choice.
- **[impl]** Scroll-linked reveals use CSS `animation-timeline: view()` as progressive enhancement only. Any self-moving element gets a pause button and starts paused under reduced motion.
- **[impl]** The Columns of Gediminas path, extracted from the emblem, is used as a motif in prototypes. G9 approval is needed before production.

## 2026-12-02 — Design direction options
- **[impl]** Three homepage directions built as static prototypes (`prototypes/`): A „Tradicija“, B „Akademija“, C „Rikiuotė“. Screenshots are in `docs/design/directions/`. Recommendation: B, with C's purple hero on the homepage and admissions pages. Awaiting owner choice.
- **[impl]** The emblem was extracted as vector SVG from style book pp. 5–6 for prototypes only. Arimo variable font (OFL) is self-hosted from `@fontsource-variable/arimo` 5.3.0.
- **[impl]** `hyphens: auto` rejected because it breaks Lithuanian headings; headings use `overflow-wrap` only.

## 2026-12-02 — Stack, sitemap and repository approved
- **[owner] D13** Stack approved: Astro (static) + Payload CMS (Postgres) + small forms API + Caddy, Docker on LKA's Linux VM (`docs/stack-proposal.md`).
- **[owner] D14** Sitemap approved as drafted (`docs/sitemap.md`). Top menu: Stojantiesiems · Studijos · Mokslas · Apie LKA · Naujienos · Kontaktai. To be refined after the content inventory.
- **[owner] D15** The repository stays **public**. Strict hygiene applies: no hostnames, IP addresses, admin paths, internal URLs, secrets or personal data, ever.

## 2026-12-02 — Stack and sitemap proposals
- **[impl]** Resolution 480 analysed from the consolidated text in force since 2026-03-01; the checklist is in `docs/compliance-480.md`. The PDF is not committed because its file metadata contains a private email address.
- **[impl]** Owner's screenshots of the current site committed to `brand/reference/` (no EXIF present).
- **[impl]** Proposed: Astro 7 (static) + Payload 3 (Postgres 18) + a Hono forms API + Caddy, on Node 26 LTS in a pnpm monorepo. Strapi was rejected because review workflows are Enterprise-only; Directus because of its source-available MSCL licence. Approved as D13.

## 2026-12-02 — Discovery
- **[owner] D1** The style book SVP-602D is the brand authority. Prototypes use the logo extracted from the PDF; official masters are required before production.
- **[owner] D2** Hosting on LKA's own Linux VM with Docker.
- **[owner] D3** Typography follows the style book: Arial, self-hosted as Arimo (metric-compatible, OFL).
- **[owner] D4** Self-hosted headless CMS for non-technical editors; static rebuild on publish.
- **[owner] D5** Draft → review → publish workflow with a designated approver.
- **[owner] D6** Migrate from a CMS Made Simple MySQL dump plus `uploads/`.
- **[owner] D7** Primary CTA "Register for selection" with an automatic seasonal fallback to "How to apply".
- **[owner] D8** Replace reCAPTCHA with non-tracking spam protection.
- **[owner] D9** Self-hosted cookieless analytics.
- **[owner] D10** Curated English core, not a full mirror.
- **[owner] D11** Design options use neutral placeholders instead of photos.
- **[owner] D12** No hard deadline; phased launch is acceptable.
- **[impl]** The style book PDF is kept out of the public repo; only non-sensitive facts are recorded.
- **[impl]** No attempt to bypass Cloudflare on lka.lt; reference material will come from the owner or IT.
