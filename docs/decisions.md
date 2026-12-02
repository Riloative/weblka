# Decision log

Newest first. Owner decisions are marked **[owner]**; implementation decisions made by the developer are marked **[impl]**. Details for discovery decisions are in `docs/discovery.md` §3.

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
