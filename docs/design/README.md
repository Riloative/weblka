# Design decision 1: overall visual direction

Status: **awaiting the owner's choice.** Prototypes are in `prototypes/` (static HTML/CSS, not production code). Open `prototypes/index.html` through a local web server, e.g. `python3 -m http.server -d prototypes`, because fonts don't load over `file://`.

All three options share:
- **The same content and page structure:** the homepage order from `docs/sitemap.md`.
- **Brand:**
  - colours from style book SVP-602D
  - **Arimo**, the self-hosted, metric-identical Arial equivalent (D3)
  - the vector emblem extracted from the style book (pp. 5–6). Official masters are still needed (O7).
- **The same accessibility basics:**
  - skip link
  - one `h1`
  - landmarks
  - visible focus
  - ≥ 44px targets
  - an accessible mobile menu toggle (Esc closes it)
  - `prefers-reduced-motion`
- **Placeholders:**
  - **grey hatched frames are photos** (D11)
  - **dashed boxes are facts LKA must supply**: dates, durations, pay, stories, the legal form and register
  - every headline and lead is **draft copy** for your review

The only reused copy is the "Apie LKA" text, the four admission step names, the step 1 text and the admissions contacts, all taken from the current site.

## Side by side (above the fold)

**Desktop, 1440px**
![Desktop comparison](directions/compare-desktop-fold.webp)

**Phone, 390px**
![Phone comparison](directions/compare-phone-fold.webp)

Tablet (820px): [compare-tablet-fold.webp](directions/compare-tablet-fold.webp)

## The options

### A „Tradicija“: evolution of today's dark site
- **Look:** near-black page, deep-burgundy sticky header, gold primary buttons and numerals, a full-bleed photo hero with uppercase headline, white news cards.
- **Strengths:** instantly familiar to current visitors, dramatic with strong photography.
- **Risks:** long institutional and legal pages read less comfortably on dark; it depends heavily on high-quality night-tone photos.

Full pages: [phone](directions/a-tradicija-phone-full.webp) · [tablet](directions/a-tradicija-tablet-full.webp) · [desktop](directions/a-tradicija-desktop-full.webp)

### B „Akademija“: light, editorial, institutional
- **Look:**
  - white page with a thin purple top rule
  - section titles marked with a purple vertical bar, the device the style book itself uses on every page
  - sentence-case bold headlines
  - a split hero with layered photos
  - large purple step numerals
  - one purple band for "what you get"
  - gold only on purple or ink
- **Strengths:** the most credible for academics and parents; the most comfortable for long content and the Resolution 480 sections; a calm authority.
- **Risks:** less emotional punch on the first screen.

Full pages: [phone](directions/b-akademija-phone-full.webp) · [tablet](directions/b-akademija-tablet-full.webp) · [desktop](directions/b-akademija-desktop-full.webp)

### C „Rikiuotė“: bold and purple-led
- **Look:**
  - purple header and hero
  - a tone-on-tone emblem watermark, echoing the style book cover
  - a heavy uppercase headline with a gold rule and a photo mosaic
  - colour-block audience tiles: gold for applicants, olive for serving soldiers, ink for the rest
  - sections in sequence: purple, white, ink, purple, gold
- **Strengths:** the strongest brand recognition and energy for 17–19-year-olds on phones.
- **Risks:** it can tip towards a recruitment poster if overused; the olive tile is the weakest pairing (4.83:1, passes AA).

Full pages: [phone](directions/c-rikiuote-phone-full.webp) · [tablet](directions/c-rikiuote-tablet-full.webp) · [desktop](directions/c-rikiuote-desktop-full.webp)

## Recommendation
**B „Akademija“ as the system, with C's purple hero field on the homepage and admissions landing pages only.**
- **Why B as the base:**
  - most of the site is study, research, institutional and legal content that reads best on a light page
  - it matches the style book's own layout
  - it gives the "serious, modern institution" impression the brief asks for
- **Why C's hero:** it adds the emotion and brand recognition that applicants need, exactly where they land.
- **What A offers:** continuity, but it carries forward the darkness that makes long pages heavy.

You can also choose any single option as it is.

## Contrast of every pairing used (WCAG 2.x)
| Option | Use | Pair | Ratio |
|---|---|---|---|
| A | text on page | `#FFFFFF` on `#151213` | 18.62:1 |
| A | muted on page | `#CFC8CA` on `#151213` | 11.32:1 |
| A | gold on page | `#FDB913` on `#151213` | 10.75:1 |
| A | gold on header | `#FDB913` on `#1F000F` | 11.38:1 |
| A | muted on cards | `#CFC8CA` on `#231F20` | 9.91:1 |
| A | CTA text | `#231F20` on `#FDB913` | 9.41:1 |
| A | news date on white | `#6B6566` on `#FFFFFF` | 5.71:1 |
| B | body text | `#231F20` on `#FFFFFF` | 16.30:1 |
| B | muted | `#5A5455` on `#FFFFFF` / `#F6F4F1` | 7.41 / 6.75:1 |
| B | purple links and buttons | `#760038` on `#FFFFFF` | 11.49:1 |
| B | gold label on purple | `#FDB913` on `#760038` | 6.64:1 |
| B | footer muted | `#D6D0D1` on `#231F20` | 10.71:1 |
| C | hero and header text | `#FFFFFF` on `#760038` | 11.49:1 |
| C | gold on purple | `#FDB913` on `#760038` | 6.64:1 |
| C | ink on gold | `#231F20` on `#FDB913` | 9.41:1 |
| C | ink on olive | `#231F20` on `#889152` | 4.83:1 |
| C | footer muted | `#E3D6DC` on `#1F000F` | 14.01:1 |

## What was verified (2026-12-02)
- **Automated accessibility:** axe-core 4 (WCAG 2.0/2.1/2.2 A+AA and best practices) at 390, 820 and 1440px reports **no violations** for any option.
- **Reflow:** **no horizontal overflow** at 320, 360, 390, 768, 820, 1024, 1280, 1440 and 1920px.
- **Fonts:** Arimo covers all Lithuanian letters (ą č ę ė į š ų ū ž and capitals) and the „ “ quotes.

**Not verified yet:**
- real iOS Safari and Android devices
- screen readers
- landscape tablet
- 200% zoom
- Lighthouse

These come in the foundations phase once the site is built in Astro.

## Notes for later
- **Emblem colour.** The emblem extracted from the PDF uses `#720A33` for the shield, slightly different from the specified `#760038`. Use the official artwork (O7) to settle this.
- **Easy-to-read and sign-language icons.** The icons in the header are placeholders. Resolution 480 p. 9 requires the **official** icons, which need to be obtained.
- **Font size.** The Arimo `latin-ext` file is 97 KB; production will subset it to Lithuanian characters only.
- **Hyphenation.** Automatic hyphenation (`hyphens: auto`) was tried and rejected: it broke headings („kari-ninku“). Headings use `overflow-wrap` only.
