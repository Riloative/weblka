# Discovery — new lka.lt

Status: **discovery complete, awaiting open items (§6) and stack/sitemap approval**. No production code yet.
Last updated: 2026-12-02.

This file records what we know, where it came from, and what is still open. Every fact below is marked with its source. Nothing here is invented; gaps are listed as open items.

---

## 1. Sources inspected

| Source | Result |
|---|---|
| Repository `riloative/weblka` | Empty apart from a C/C++ `.gitignore` (to be replaced). **The repository is public.** |
| `/brand` folder named in the brief | Does not exist. No saved homepage copy, no logo files. |
| Style book `LKA_stiliaus_knyga.pdf` (uploaded in chat) | Read in full: 45 pages, Adobe InDesign, created 2024-01-11. **Not committed** (see §2.6). |
| https://www.lka.lt/ | **Not accessible from the build environment.** Cloudflare returns HTTP 403 with a bot challenge. We did not try to bypass it. The facts in the brief about the current site (colours, fonts, navigation, problems) are taken as given but **not independently verified**. |
| Web Archive copy of lka.lt | Rate-limited (HTTP 429) from the build environment; not used. |
| Government Resolution No. 480 | Only the act's header was read (INFOLEX); the official registers block automated access. See §5. |

---

## 2. Brand — confirmed from the style book (SVP-602D)

The cover reads "Patvirtinta … 2024 m. d. įsakymu Nr. … „Dėl Standartinės veiklos procedūros Nr. SVP-602D aprašo …“". The **date and order number are blank** in this copy. → Open item O1.

### 2.1 Logo
- The primary logo is the coloured LKA emblem: a dark-purple shield with a silver upward sword, an open white book with gold Columns of Gediminas, and a double gold oak-leaf wreath. It sits next to the full name „Generolo Jono Žemaičio Lietuvos karo akademija“ („General Jonas Zemaitis Military Academy of Lithuania“), laid out horizontally (pp. 5–6).
- The dark purple "corresponds to the colour designated for military training" (p. 6).
- Lockups: name in 2 lines to the right (primary), 4 lines to the right, or 2 lines below (pp. 12–14).
- Clear space: `2a` around the lockup, where `a` is the cap height unit (p. 11).
- Alternatives: full colour (primary), greyscale, solid black/white (p. 8).
- Emblem without the name only for formal items (diplomas, certificates) or stylistically in representational material (p. 9).
- Approved backgrounds for the logo (p. 15): white, LKA purple, olive green and near-black.
- Stylised logo: a portrait of Gen. Jonas Žemaitis-Vytautas by Mantas Petravičius, for varied communication (p. 16).
- Sub-unit logos exist for VDKK, VJŠKK and OPŠKK; research groups use the LKA lockup plus the group name, separated by a rule (pp. 18–22).

### 2.2 Colours (p. 7, RGB column; hex values derived from it)

| Token (proposed) | Style book name | RGB | Hex | Current site (per brief) |
|---|---|---|---|---|
| `brand.purple` | Purpurinė (Pantone 208 C) | 118/0/56 | `#760038` | `#760139` |
| `brand.gold` | „Auksas“ (Pantone 871 C) | 253/185/19 | `#FDB913` | `#F5AE14` |
| `brand.silver` | „Kalavijas“ (Pantone 877 C) | 192/192/192 | `#C0C0C0` | — |
| `brand.white` | „Knyga“ | 255/255/255 | `#FFFFFF` | `#FFFFFF` |
| `brand.olive` *(sampled)* | not named in colour table | — | `#889152` | — |
| `brand.ink` *(sampled)* | not named in colour table | — | `#231F20` | `#111111` / `#0E0B0D` |

Olive and ink were sampled from the rendered PDF (pp. 7, 15, 42), not taken from a specification, so treat them as approximate. Slide templates use three colours: ink, purple and white (p. 42).

### 2.3 Contrast check (WCAG 2.x relative luminance)

| Pair | Ratio | Usable for |
|---|---|---|
| White on purple `#760038` | 11.49:1 | All text |
| Purple on white | 11.49:1 | All text, links, focus rings |
| Gold on purple | 6.64:1 | All text |
| Gold on ink `#231F20` | 9.41:1 | All text |
| White on ink | 16.30:1 | All text |
| Silver on purple | 6.32:1 | All text |
| Ink on gold | 9.41:1 | All text (e.g. gold buttons) |
| Ink on olive | 4.83:1 | Normal text (AA) |
| White on olive | 3.38:1 | **Large text / UI only** |
| Purple on `#111111` | 1.64:1 | **Never** for text or essential UI |
| Gold on white | 1.73:1 | **Never** for text or essential UI |

### 2.4 Typography (pp. 24–27)
- **Arial** for all LKA communication, explicitly "informacijai tinklalapiuose pateikti", and always with the main emblem.
- Capture It and Stencil only for informal/stylised materials, **never with the main emblem**.
- **Decision (D3):** follow the style book. Self-host **Arimo** (SIL OFL, metric-compatible with Arial) with an `Arial` fallback, so rendering is identical on Android/Linux. Lithuanian glyph coverage (ą č ę ė į š ų ū ž, „ “) to be verified when subsetting.
- The brief's Hanken Grotesk / Outfit are therefore **not** used.

### 2.5 Slogan and photography
- Slogan: „Mūsų ginklas, mūsų mokslas – Lietuvai Tėvynei“ (p. 29).
- Photography rules (p. 31): photographing on military territory requires permission from the heads of G2/3/5 and G9; soldiers in photos must comply with uniform regulations. Leadership portraits are half-turned, standing, with the LKA battle flag visible on the right (p. 32).
- Style questions go to the G9 department (p. 44).

### 2.6 Why the PDF is not committed
The repository is public. The style book contains a named staff member's phone number and email (sample invitation, p. 38), and we don't know whether LKA publishes the book. Only the non-sensitive facts above are recorded. → Open item O2.

---

## 3. Decisions taken in discovery (owner's answers, 2026-12-02)

| # | Topic | Decision |
|---|---|---|
| D1 | Brand source | The style book SVP-602D is the authority. Prototypes use the vector logo extracted from the PDF; official SVG/EPS masters from G9 are needed before production. |
| D2 | Hosting | LKA's own server: **Linux VM, Docker allowed**. No vendor-specific cloud services. |
| D3 | Typography | Arial per the style book (self-hosted Arimo). |
| D4 | CMS | **Self-hosted headless CMS**, used by a small team of non-technical editors for news, events, galleries and pages in LT and EN. Admin isolated with MFA; publishing triggers a static rebuild. |
| D5 | Publishing workflow | **Draft → review → publish**, with a designated approver, scheduled publishing and version history. |
| D6 | Content migration | IT provides a **MySQL dump of CMS Made Simple plus the `uploads/` directory**, with admin/personal data stripped. This gives the migration source and the redirect map. Crawling is not possible from the build environment. |
| D7 | Primary CTA | Keep **"Register for selection"** while registration is open; switch automatically to **"How to apply"** outside the window, using dates set in the CMS. |
| D8 | Anti-spam | Replace reCAPTCHA with **non-tracking protection**: honeypot, minimum fill time, server-side validation, CSRF, per-IP rate limiting, plus a self-hosted proof-of-work challenge (e.g. ALTCHA). |
| D9 | Analytics | **Self-hosted, cookieless** analytics on LKA infrastructure. |
| D10 | English | **Curated core**: About, programmes, international/Erasmus+, research and journals, selected news, contacts, and legal/accessibility pages. The switcher falls back to the nearest section. |
| D11 | Photography in design options | **Neutral, clearly marked placeholders** first; real approved photos later. |
| D12 | Deadline | **No hard deadline.** Quality first; phased launch is acceptable. |

---

## 4. Consequences of these answers

- **Registration form on lka.lt (high risk).** The selection registration is a form on lka.lt today, so the new site will collect personal data from applicants, some of them minors (17-year-olds). This needs:
  - a hardened form backend: server-side validation, CSRF, rate limiting, no third-party scripts, encryption in transit and at rest;
  - a defined destination for the data (who receives it and how);
  - a retention period, a privacy notice, and probably a DPIA with the LKA data protection officer.

  This is the largest single piece of backend risk on the site. → Open item O3.
- **Static public site plus an isolated CMS.** This matches a Linux/Docker server well. The public web container serves only pre-rendered files. The CMS container sits on an internal network or VPN with MFA. A small form/API service handles registration and the newsletter.
- **Public repository.** Server hostnames, IP addresses, internal URLs, admin paths and deployment details must never be committed; they go in deployment secrets/config held by LKA IT. The CSP, security headers and redirect map may be public. → Open item O4.

---

## 5. Government Resolution No. 480

**Verification status: partial.** e-tar.lt, e-seimas.lrs.lt, lrv.lt (incl. VSSA/IVPK) and the Web Archive all blocked automated access from the build environment. The only part of the act read directly was its header, preamble and resolution points 1–2, on INFOLEX (https://www.infolex.lt/ta/68510). **The Description (Aprašas) itself, where the requirements are, was not read.** Everything marked *secondary* comes from:
- VSSA news summaries
- other institutions' compliant sites and accessibility statements
- vendor articles

Point numbers are deliberately left out where they could not be confirmed. → Open item O13.

### 5.1 Version and applicability
- **Title:** Government Resolution No. 480 of 2003-04-18, "Dėl Bendrųjų reikalavimų valstybės ir savivaldybių institucijų ir įstaigų interneto svetainėms ir mobiliosioms programoms".
- **Current consolidated version:** in force since **2026-03-01**, after amendment by Resolution No. 918 of 2025-12-17 (TAR 2025-12-18, No. 2025-21876). *Read in the act header.*
- **Legal basis:** Law on the Right to Obtain Information and Data Re-use; transposes Directive (EU) 2016/2102. **Supervisor:** the State Digital Solutions Agency (VSSA). *Read in the act header.*
- **Applies to LKA:** almost certainly. LKA is a state higher-education institution under KAM, and the Directive covers public-sector bodies. Not checked: LKA's exact legal form, and whether any national-defence exemption applies. The reduced scope that schools cite does not apply to universities. → Open item O14.

### 5.2 What the 2026 version changed (*secondary*: VSSA notice summarised in search results, 2026-04-01)
- A representative home page is mandatory, carrying all prescribed information.
- **The section structure is fixed.** Sections may be added, but the main sections and sub-sections must not be renamed.
- Easy-to-read Lithuanian and Lithuanian Sign Language information is required.
- Information must be updated at least every 3 months; foreign-language information is required.
- VSSA's most common findings:
  - no "Informacijos rodyklė"
  - section names that differ from the Description
  - no foreign-language information
  - content in the wrong section

### 5.3 Mandatory sections, as used on compliant sites (*secondary*; exact list to be confirmed from the Description)

| Section | Sub-sections seen |
|---|---|
| Struktūra ir kontaktai | — |
| Teisinė informacija | Teisės aktai; Teisės aktų projektai; Tyrimai ir analizės; Teisės aktų pažeidimai; Galiojančio teisinio reguliavimo poveikio ex post vertinimas |
| Veiklos sritys | — |
| Korupcijos prevencija | — |
| Administracinė informacija | Nuostatai; Planavimo dokumentai; Darbo užmokestis; Paskatinimai ir apdovanojimai; Viešieji pirkimai; Biudžeto vykdymo ataskaitų rinkiniai; Finansinių ataskaitų rinkiniai; Ūkio subjektų priežiūra; Tarnybiniai lengvieji automobiliai |
| Paslaugos | — |
| Atviri duomenys | — |
| Asmens duomenų apsauga | — |
| Pranešėjų apsauga | — |
| Nuorodos | — |
| Dažniausiai užduodami klausimai | — |
| Informacijos rodyklė | — |

- **Also seen, not confirmed as required:** Lengvai suprantama kalba, Gestų kalba, Konsultavimasis.
- **Not confirmed as required:** "Apie įstaigą", "Naujienos", "Karjera", "Svetainės medis". The new site will keep the institutional pages the current site has anyway.
- **Home-page identity block** (older wording, *secondary*): the state coat of arms or registered logo, the institution's name, legal form, address, legal-entity code, the register where its data is held, and VAT code.

### 5.4 Accessibility requirements (*secondary*)
- **Standard:** LST EN 301 549, equivalent to WCAG 2.1 AA. Our target is WCAG 2.2 AA, which exceeds it.
- **Accessibility statement** („Atitikties paraiška“, often titled „Prieinamumo paraiška“), on the VSSA template under Implementing Decision (EU) 2018/1523. It contains:
  - date prepared and last reviewed
  - assessment method (simplified monitoring per Decision (EU) 2018/1524)
  - compliance status and a list of inaccessible content with reasons
  - a feedback contact
  - the complaint route to VSSA

  It is reviewed at least yearly.
- **Easy-to-read Lithuanian:** follow the Vilnius University easy-to-read guidelines and the Minister of Social Security and Labour's order A1-784 (2023-11-29).
- **Lithuanian Sign Language:** information marked with the official sign-language icon.

### 5.5 Related acts the site must also satisfy
- Directive (EU) 2016/2102 and Implementing Decisions 2018/1523 and 2018/1524
- Law on Whistleblower Protection
- Public Procurement Law
- Public Sector Accountability Law
- Law on the State Coat of Arms
- GDPR and the Law on Legal Protection of Personal Data
- Law on Electronic Communications (cookie consent)
- Cybersecurity Law and Government Resolution No. 716 (electronic information security)
- KAM internal IT/security rules

The last three were not researched here and need confirmation with LKA legal/IT.

### 5.6 Not found anywhere accessible
Requirements on domain, hosting location, HTTPS, RSS, sitemap, retention/archiving, and cookies/analytics. These are to be read from the Description directly (O13).

### 5.7 How this shapes the build
- The sitemap will use the **exact Description section names** in Lithuanian, as fixed CMS page types that editors cannot rename.
- An **"Informacijos rodyklė"** will be generated automatically.
- The accessibility statement will follow the VSSA template.
- A **"last updated" date** will show on every page.
- The CMS will raise a reminder when a mandatory section hasn't been touched for 3 months.

---

## 6. Open items (owner to answer or obtain)

| # | Item | Who |
|---|---|---|
| O1 | Is SVP-602D formally approved and current? The cover's date and order number are blank in our copy. | G9 |
| O2 | May the style book PDF be committed to the public repo, or kept outside it? | Owner / G9 |
| O3 | Registration form: which fields; who receives the data and how; the retention period; whether a DPIA exists; whether the form must stay on lka.lt or could move to an existing KAM system. | Admissions + DPO |
| O4 | Is it acceptable for the repository to stay **public**? Recommended: make it private, or keep it public with strict hygiene (no infrastructure details). | Owner |
| O5 | Newsletter: which service sends it today, where the subscriber list lives, and whether consent records exist. | Owner / IT |
| O6 | CMS Made Simple MySQL dump + `uploads/` export (D6), with personal data stripped. | LKA IT |
| O7 | Official logo masters (SVG/EPS, all variants and sub-unit logos) and the official slide template. | G9 |
| O8 | Approved photo set (15–30 images) for the final design, cleared under the G2/3/5 and G9 rules. | G9 |
| O9 | Admissions facts for the "How to apply" page: dates, requirements (age, health, fitness, grades), steps. To be taken from existing lka.lt content or admissions staff, never invented. | Admissions |
| O10 | Server details: OS/version, whether Cloudflare (or another CDN/WAF) stays in front, how deployments may reach the server (CI push over SSH, or pull from a registry), backup policy, TLS certificates. | LKA IT |
| O11 | Visual reference of the current site. Since lka.lt can't be fetched from the build environment, either screenshots (phone and desktop) committed to `/brand/reference/`, or a temporary Cloudflare allow-rule for an identified crawler. | Owner / IT |
| O12 | Integrations to confirm: `mano.lka.lt` SSO link, journal/library/conference subdomains, YouTube channel, social accounts, events calendar source. | Owner |
| O13 | **Text of the current Resolution 480 Description** (version since 2026-03-01). Either open https://www.e-tar.lt/portal/lt/legalAct/TAR.3FB3953EFFDC/asr in a browser and save it as PDF or text into `docs/legal/`, or have LKA legal provide its checklist. This confirms the section list and point numbers in §5. | Owner / legal |
| O14 | Confirm that LKA falls under Resolution 480 without any national-defence exemption, and who at LKA is responsible for the accessibility statement and the 3-month updates. | LKA legal |

---

## 7. Next step

Propose the technology stack (with current versions checked against official docs) and a draft sitemap for approval, then build the visual direction options (§ "How we work together", step 2).
