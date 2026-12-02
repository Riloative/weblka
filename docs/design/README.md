# Design decision 1: overall visual direction

Status: **E „Kinetika“ chosen by the owner (D17, 2026-12-02).** Three variations of E (E1–E3) are now **awaiting the owner's choice**. Rounds 1 and 2 are kept below for the record.

Prototypes are in `prototypes/` (static HTML/CSS, not production code). Open `prototypes/index.html` through a local web server, e.g. `python3 -m http.server -d prototypes`, because fonts don't load over `file://`.

## Round 3: three ways to take E „Kinetika“ forward

You particularly liked the moment where **the page holds still while you scroll through the four admission steps** (a pinned, or sticky, scroll section). Each variation keeps that idea but does it differently, and also changes the mood of the page.

| | E1 „Naktis“ | E2 „Bordo“ | E3 „Diena ir naktis“ |
|---|---|---|---|
| **Mood** | E's black and gold, refined; the outlined „LYDERIAI“ drifts as you scroll | Deep burgundy-black with gold hairlines; the headline rises in word by word | Cinematic dark sections alternate with light "day" sections for easy reading |
| **The four steps** | The section **pins and the steps slide in sideways**, each a full panel with its own photo, while a gold progress bar fills | The steps are **cards that stack on top of each other like a deck** as you scroll; the last card, „Kvietimas studijuoti“, is gold | The screen pins and the steps play as **chapters, one at a time**: each fades in and out, and a dot rail shows where you are |
| **Phone** | Panels slide sideways; the "register" button stays on screen | Shortened cards stack and each stays fully readable | A compact dot rail at the top, one step at a time below |
| **Best for** | The "wow" of the original E, with a stronger pinned moment | The most emotional, ceremonial feel; it works in every browser | Long-term practicality: light sections make content-heavy pages comfortable |

**Pinned steps, frame by frame (motion on).** Watch the videos for the real effect:

| | Desktop | Phone | Videos |
|---|---|---|---|
| E1 | ![E1 desktop](e-variants/e1-naktis-desktop-pinned-steps.webp) | ![E1 phone](e-variants/e1-naktis-phone-pinned-steps.webp) | [desktop](e-variants/motion/e1-naktis-desktop.mp4) · [phone](e-variants/motion/e1-naktis-phone.mp4) |
| E2 | ![E2 desktop](e-variants/e2-bordo-desktop-pinned-steps.webp) | ![E2 phone](e-variants/e2-bordo-phone-pinned-steps.webp) | [desktop](e-variants/motion/e2-bordo-desktop.mp4) · [phone](e-variants/motion/e2-bordo-phone.mp4) |
| E3 | ![E3 desktop](e-variants/e3-diena-naktis-desktop-pinned-steps.webp) | ![E3 phone](e-variants/e3-diena-naktis-phone-pinned-steps.webp) | [desktop](e-variants/motion/e3-diena-naktis-desktop.mp4) · [phone](e-variants/motion/e3-diena-naktis-phone.mp4) |

**Full pages, in their static form.** This is what visitors with reduced motion see:
- E1: [phone](e-variants/e1-naktis-phone-full.webp) · [tablet](e-variants/e1-naktis-tablet-full.webp) · [desktop](e-variants/e1-naktis-desktop-full.webp)
- E2: [phone](e-variants/e2-bordo-phone-full.webp) · [tablet](e-variants/e2-bordo-tablet-full.webp) · [desktop](e-variants/e2-bordo-desktop-full.webp)
- E3: [phone](e-variants/e3-diena-naktis-phone-full.webp) · [tablet](e-variants/e3-diena-naktis-tablet-full.webp) · [desktop](e-variants/e3-diena-naktis-desktop-full.webp)

### Recommendation (round 3)
**E3 „Diena ir naktis“.**
- **The steps:** its one-step-at-a-time chapters give the strongest version of the pinned moment you liked. Each step gets the whole screen, and the dot rail always shows "where am I".
- **The rest of the site:** the light sections solve E's main weakness, because study programmes, news and the legal sections read best on a light background.
- **The alternatives:** E1 is the closest to what you saw, with a bigger moment. E2 is the most ceremonial, and its stacking works even in older browsers.

The pieces combine freely: for example, E2's burgundy palette with E3's chapters.

### How the pinned section behaves (all variations)
- **Mechanism:**
  - built with CSS only (scroll-driven animations plus `position: sticky`), with no JavaScript scroll hijacking
  - the visitor's own scrolling drives it, so it never moves on its own and never traps the page
- **Fallback:** with **reduced motion** turned on, or in a browser without scroll-driven animations, the steps show as a normal list. E2's deck uses only `sticky`, which works everywhere, and is turned off under reduced motion.
- **All content is always in the page**, in reading order, for screen readers and search engines.
- **The "register" button** stays on screen throughout the pinned section.
- **Length:** the pinned section adds about 3–4 screen-heights of scrolling. The exact length can be tuned once real content is in.

### Verified (round 3, 2026-12-02)
- **Static form:** axe-core 4 (WCAG 2.0/2.1/2.2 A+AA and best practices) reports **no violations** at 390, 820 and 1440px. **No page-level horizontal overflow** at 320, 360, 390, 768, 820, 1024, 1280, 1440 and 1920px (with motion enabled).
- **Pinned state:** with motion on and the page paused mid-pin, axe reports **no violations** on phone (390px) or desktop (1440px).
- **Recordings:** scroll videos at 1280×720 and 390×844 show the pin, slide, stack and chapter effects.

**Not verified yet:**
- real iOS Safari and Android devices (scroll-driven animations need current Safari)
- screen readers
- 200% zoom
- Lighthouse

---

## Round 2: modern directions (E „Kinetika“ chosen)

You rejected round 1 (A–C) on 2026-12-02 because it "looks very similar to what we have now… boring".

**What changed from round 1:**
- **Structure:** every option has a different page structure, not only different colours. Round 1 shared one skeleton.
- **Placeholders:** tinted, grained photo placeholders replace grey hatching, so the layouts read as designed.
- **Motion:** purposeful, scroll-linked motion, which still screenshots can't show. Watch the MP4s.

**Still the same:**
- **Brand:** style-book colours, Arimo (Arial, D3), the emblem, and the same draft content.
- **Accessibility basics:**
  - skip link
  - one `h1`
  - landmarks
  - visible focus
  - ≥ 44px targets
  - an accessible menu
  - reduced-motion support

**Motion rules:**
- **Scroll-linked reveals** (`animation-timeline: view()`) are progressive enhancement. Content is never hidden without support or with reduced motion.
- **Self-moving elements** (E's marquee and hero video) have a visible **pause** button (WCAG 2.2.2) and start paused when the visitor prefers reduced motion.

### Side by side (above the fold)

**Desktop, 1440px**
![Round 2 desktop comparison](directions-r2/compare-desktop-fold.webp)

**Phone, 390px**
![Round 2 phone comparison](directions-r2/compare-phone-fold.webp)

Tablet (820px): [compare-tablet-fold.webp](directions-r2/compare-tablet-fold.webp)

### D „Bento“: light and modular
- **Look:**
  - a floating, blurred pill navigation
  - a hero built as a **bento grid** of rounded tiles: a purple headline tile with a faint Columns of Gediminas mark, a photo, a gold "register now" tile, an ink "1919" tile and a second photo
  - audience cards with icons
  - four connected step cards, with the current step highlighted
  - a swipeable story rail on phones
  - news as a bento with a dark events tile
  - pill toggles for the newsletter
  - a floating footer card
- **Strengths:** product-grade and friendly, very good on phones, and the tile system carries over easily to programme, news and legal pages.
- **Risks:** the bento look is widely used by tech companies, so it needs strong photography to feel "LKA" rather than generic.

Full pages: [phone](directions-r2/d-bento-phone-full.webp) · [tablet](directions-r2/d-bento-tablet-full.webp) · [desktop](directions-r2/d-bento-desktop-full.webp) · **motion: [d-bento-scroll.mp4](directions-r2/motion/d-bento-scroll.mp4)**

### E „Kinetika“: dark and cinematic
- **Look:**
  - a full-screen hero for a muted video with a poster frame and a **pause** button
  - a giant outlined word „LYDERIAI“ behind the headline
  - a slow, pausable **marquee** of values (Lyderystė · Garbė · Tarnystė · Mokslas · Bendrystė, **draft**)
  - "Kas jūs?" as an **oversized index** whose rows fill purple on hover
  - the four admission steps as a **sticky scroll story**: the left panel stays put while a gold progress bar fills and huge outlined numerals scroll past
  - „BAKALAURAS + LEITENANTAS“ in monumental type
  - a gold newsletter band
  - the slogan set huge in the footer
- **Strengths:** the most "wow" and emotional for 17–19-year-olds.
- **Risks:**
  - dark again, so long institutional pages need a lighter template
  - it depends most of all on real video and photos
  - it's the heaviest on motion

Full pages: [phone](directions-r2/e-kinetika-phone-full.webp) · [tablet](directions-r2/e-kinetika-tablet-full.webp) · [desktop](directions-r2/e-kinetika-desktop-full.webp) · **motion: [e-kinetika-scroll.mp4](directions-r2/motion/e-kinetika-scroll.mp4)**

### F „Monumentas“: white, Swiss and monumental
- **Look:**
  - a visible column grid
  - a monumental tight headline with „Lietuva.“ in purple
  - **three vertical photo strips of different heights**, an abstract nod to the three Columns of Gediminas in the emblem
  - numbered sections (01)–(07) with heavy rules
  - lettered audience tiles that invert to purple on hover
  - a horizontal timeline with giant numerals
  - the statement „Bakalauro diplomas ir **leitenanto laipsnis** — vienoje vietoje.“ with a gold highlighter
  - an editorial news list, and stories in greyscale that turn to colour on hover
  - a giant purple „LKA“ in the footer
- **Strengths:** distinctive and confident; reads as both a serious university and a military institution.
- **Risks:** it can feel austere without strong photography.

Full pages: [phone](directions-r2/f-monumentas-phone-full.webp) · [tablet](directions-r2/f-monumentas-tablet-full.webp) · [desktop](directions-r2/f-monumentas-desktop-full.webp) · **motion: [f-monumentas-scroll.mp4](directions-r2/motion/f-monumentas-scroll.mp4)**

### Recommendation (round 2, not taken: you chose E)
**D „Bento“ as the system, borrowing E's sticky four-step admission story for the admissions page.**
- **Why D:**
  - it's the most modern-feeling option that still works for *every* template: programmes, news, legal sections
  - it's the best on phones, where most applicants are
  - its tiles give each audience an obvious tap target
- **What E adds:** the sticky story makes "how do I apply" memorable.
- **Choose E as it is** if first-impression drama for teenagers matters most.
- **Choose F** if you want the most distinctive, least "template-like" result.

### Contrast of the new pairings (WCAG 2.x)
| Option | Use | Pair | Ratio |
|---|---|---|---|
| D | body text | `#231F20` on `#F3F0EC` | 14.35:1 |
| D | muted on page / cards | `#5D5758` on `#F3F0EC` / `#FFFFFF` | 6.23 / 7.07:1 |
| D | step numerals (large) | `#8A8183` on `#FFFFFF` | 3.78:1 |
| D | hero lead | `#F8E9F0` on `#760038` | 9.80:1 |
| D | gold eyebrow on purple | `#FDB913` on `#760038` | 6.64:1 |
| D | gold tiles and buttons | `#231F20` on `#FDB913` | 9.41:1 |
| E | text / muted | `#FFFFFF` / `#BDB5B7` on `#121011` | 18.95 / 9.44:1 |
| E | gold labels | `#FDB913` on `#121011` | 10.94:1 |
| E | footer slogan (large) | `#7A7072` on `#121011` | 3.96:1 |
| E | marquee | `#FFFFFF` on `#760038` | 11.49:1 |
| F | text / muted | `#231F20` / `#5A5455` on `#FFFFFF` | 16.30 / 7.41:1 |
| F | accent text | `#760038` on `#FFFFFF` | 11.49:1 |
| F | timeline numerals (large) | `#8A8183` on `#FFFFFF` | 3.78:1 |
| F | event dates | `#FDB913` on `#231F20` | 9.41:1 |

### Verified (round 2, 2026-12-02)
- **Automated accessibility:** axe-core 4 (WCAG 2.0/2.1/2.2 A+AA and best practices) at 390, 820 and 1440px reports **no violations** for D, E or F.
- **Reflow:** **no page-level horizontal overflow** at 320, 360, 390, 768, 820, 1024, 1280, 1440 and 1920px. Swipe rails and the marquee scroll inside their own containers.
- **Desktop headers:** single-line at 1024, 1280 and 1440px.
- **Motion:** scroll recordings at 1280×720 with motion enabled confirm the reveals, the marquee and the sticky progress bar.

**Not verified yet:**
- real iOS Safari and Android devices
- screen readers
- 200% zoom
- Lighthouse

**Browser note:** scroll-linked animation (`animation-timeline`) is in current Chromium and Safari; browsers without it simply show static content.

### Notes for round 2
- **Photography makes the biggest difference.** All three options, E above all, are designed around real photos and short video. With placeholders they show perhaps half of their final effect. A first set of 10–15 approved photos (O8) would let me show the chosen option properly.
- **The Columns of Gediminas motif** (D's hero mark, F's three strips) is taken from the emblem. **Ask G9 to approve this use** before production.
- **The value words** in E's marquee are draft copy and need LKA's own wording.

---

## Round 1 (rejected 2026-12-02: too similar to the current site)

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

#### Side by side (above the fold)

**Desktop, 1440px**
![Desktop comparison](directions/compare-desktop-fold.webp)

**Phone, 390px**
![Phone comparison](directions/compare-phone-fold.webp)

Tablet (820px): [compare-tablet-fold.webp](directions/compare-tablet-fold.webp)

### The options

#### A „Tradicija“: evolution of today's dark site
- **Look:** near-black page, deep-burgundy sticky header, gold primary buttons and numerals, a full-bleed photo hero with uppercase headline, white news cards.
- **Strengths:** instantly familiar to current visitors, dramatic with strong photography.
- **Risks:** long institutional and legal pages read less comfortably on dark; it depends heavily on high-quality night-tone photos.

Full pages: [phone](directions/a-tradicija-phone-full.webp) · [tablet](directions/a-tradicija-tablet-full.webp) · [desktop](directions/a-tradicija-desktop-full.webp)

#### B „Akademija“: light, editorial, institutional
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

#### C „Rikiuotė“: bold and purple-led
- **Look:**
  - purple header and hero
  - a tone-on-tone emblem watermark, echoing the style book cover
  - a heavy uppercase headline with a gold rule and a photo mosaic
  - colour-block audience tiles: gold for applicants, olive for serving soldiers, ink for the rest
  - sections in sequence: purple, white, ink, purple, gold
- **Strengths:** the strongest brand recognition and energy for 17–19-year-olds on phones.
- **Risks:** it can tip towards a recruitment poster if overused; the olive tile is the weakest pairing (4.83:1, passes AA).

Full pages: [phone](directions/c-rikiuote-phone-full.webp) · [tablet](directions/c-rikiuote-tablet-full.webp) · [desktop](directions/c-rikiuote-desktop-full.webp)

### Recommendation
**B „Akademija“ as the system, with C's purple hero field on the homepage and admissions landing pages only.**
- **Why B as the base:**
  - most of the site is study, research, institutional and legal content that reads best on a light page
  - it matches the style book's own layout
  - it gives the "serious, modern institution" impression the brief asks for
- **Why C's hero:** it adds the emotion and brand recognition that applicants need, exactly where they land.
- **What A offers:** continuity, but it carries forward the darkness that makes long pages heavy.

You can also choose any single option as it is.

### Contrast of every pairing used (WCAG 2.x)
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

### What was verified (2026-12-02)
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

### Notes for later
- **Emblem colour.** The emblem extracted from the PDF uses `#720A33` for the shield, slightly different from the specified `#760038`. Use the official artwork (O7) to settle this.
- **Easy-to-read and sign-language icons.** The icons in the header are placeholders. Resolution 480 p. 9 requires the **official** icons, which need to be obtained.
- **Font size.** The Arimo `latin-ext` file is 97 KB; production will subset it to Lithuanian characters only.
- **Hyphenation.** Automatic hyphenation (`hyphens: auto`) was tried and rejected: it broke headings („kari-ninku“). Headings use `overflow-wrap` only.
