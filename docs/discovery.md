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
| Owner's screenshots of lka.lt (2026-12-02) | Homepage, admissions page, registration form, strategy page, 2025 news archive. Committed to `brand/reference/`. See §2.7. |
| https://www.lka.lt/ | **Not accessible from the build environment.** Cloudflare returns HTTP 403 with a bot challenge. We did not try to bypass it. The facts in the brief about the current site (colours, fonts, navigation, problems) are taken as given but **not independently verified**. |
| Web Archive copy of lka.lt | Rate-limited (HTTP 429) from the build environment; not used. |
| Government Resolution No. 480 | Consolidated text in force since 2026-03-01, supplied by the owner as PDF and read in full. See §5. |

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

### 2.7 Current site: observations from the owner's screenshots (`brand/reference/`)
- **Look.** Near-black page, deep-burgundy header band over a darkened photo, white cards, burgundy round icon buttons, and gold line icons. Labels are uppercase with wide letter-spacing. Utility icons sit top right: search, easy-to-read, sign language, sitemap, LT switcher.
- **Homepage, top to bottom:**
  - news carousel next to the events calendar
  - newsletter sign-up with three checkboxes (Stojantiesiems / Skaitantiems / Alumnams), next to a reCAPTCHA badge
  - teaser "Dar nesusipažinote su LKA? Užsiregistruokite į įžanginį pokalbį…"
  - "Apie LKA" text block
  - "Bakalauro diplomas / leitenanto laipsnis" photo collage
  - photo carousel
  - video library carousel
- **Admissions page ("Stojantiesiems"):**
  - four numbered steps: 1 Atranka, 2 Sveikatos patikra, 3 Prašymas studijuoti, 4 Kvietimas studijuoti
  - buttons "Registruokis" and "Pasiruošk ir dalyvauk"
  - published admissions contact: tel. +370 682 31 072, lka.atranka@mil.lt
  - accordions: Reikalavimai stojantiesiems, Konkursinis balas, Papildomi balai

  This is a good basis for the new step-by-step journey.
- **Registration form** (a modal on the admissions page):
  - fields: Vardas*, Pavardė*, El. paštas*, Telefonas*, Gyvenamoji vieta (city or village only), and Mokykla + year of (expected) secondary-school completion
  - submit button "Siųsti", with reCAPTCHA
  - **no privacy notice or purpose statement is visible next to the form**
- **Cookie banner.** It says cookies are used "statistikos ir rinkodaros tikslais", which confirms marketing tracking today.
- **Strategy page:**
  - left sub-navigation
  - accordions (Misija, Vizija, Uždavinys, Rengimo ir ugdymo pagrindas, Kariūno credo)
  - downloadable reports for 2021–2025
  - a large **strategy infographic delivered as an image with all its text inside**, which needs an accessible HTML equivalent
  - the slogan in italic serif
- **News archive (2025):** one very long page; most cards have no image; titles are truncated; year navigation sits on the left.
- **Footer:**
  - address, phone, lka@mil.lt and legal-entity code
  - akademijos.budetojas@mil.lt
  - Instagram, Facebook and YouTube
  - "Naudinga informacija" links: Stojantiesiems, Struktūra ir kontaktai, Veiklos sritys, Nuorodos, Karjera
  - Slapukų parinktys, Duomenų apsauga
  - "© 2024"
  - "Sukurta: TEXUS"
- **Current top-level navigation (confirmed):** APIE LKA, STOJANTIESIEMS, STUDIJUOJANTIEMS, KARIAMS/DARBUOTOJAMS, SKAITANTIEMS, TARNYBA LK, NAUJIENOS.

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

## 5. Government Resolution No. 480: what applies to LKA

**Source:** the consolidated text of the Description (*Aprašas*) in force since **2026-03-01**, last amended by Resolution No. 918 of 2025-12-17 (TAR 2025-21876). You supplied it as PDF; the canonical copy is https://www.e-tar.lt/portal/lt/legalAct/TAR.3FB3953EFFDC/asr. Point numbers below are from that text; "13.3¹" etc. are superscript sub-points. The PDF is not committed, because its file metadata contains a private email address. The point-by-point checklist is in `docs/compliance-480.md`.

### 5.1 Questions about applicability (for LKA legal: O15–O17)
- **Mano vyriausybė portal, p. 3 ¶2.** Some bodies must publish the mandatory information in the **"Mano vyriausybė" portal** (lrv.lt) instead of their own site: ministries, institutions under ministries, and "kitos šioms įstaigoms pavaldžios biudžetinės įstaigos, … įgaliotos atlikti viešąjį administravimą". Whether LKA, a state budget institution under KAM, is "authorised to perform public administration" decides whether the mandatory sections live on lka.lt or on lrv.lt. The current lka.lt hosts them itself.
- **Public-service exemption, p. 3 ¶7.** Institutions that **provide public services to persons** are exempt from p. 13.2 "Teisinė informacija", and from p. 10 only if their founding documents allow advertising. Higher education is a public service, so LKA may be exempt. Under p. 14, an exempt section must still exist and say why the information isn't provided, unless the requirement doesn't apply at all.
- **National-defence exemption, p. 17.** The head of the institution may approve a list of positions whose contact details, functions and requirements are **not published**, or published only in summary, and may withhold information on commissions and working groups. This is the legal basis for operational-security limits on staff listings (p. 16.3, 16.4, 16.9).

### 5.2 Mandatory structure (p. 13)
Section names must stay as the act names them. Menu headings must be ≤ 4 meaningful words. Sections may be added, but none removed (p. 14).

| Point | Section / area |
|---|---|
| 13.1 | Struktūra ir kontaktinė informacija |
| 13.2 | Teisinė informacija → Teisės aktai; Teisės aktų projektai; Tyrimai ir analizės; Teisės aktų pažeidimai; Galiojančio teisinio reguliavimo poveikio ex post vertinimas *(see 5.1)* |
| 13.3 | Veiklos sritys |
| 13.3¹ | Pranešėjų apsauga |
| 13.4 | Korupcijos prevencija |
| 13.5 | Administracinė informacija → Nuostatai; Planavimo dokumentai; Darbo užmokestis; Paskatinimai ir apdovanojimai; Viešieji pirkimai; Biudžeto vykdymo ataskaitų rinkiniai; Finansinių ataskaitų rinkiniai; Ūkio subjektų priežiūra; Tarnybiniai lengvieji automobiliai; Lėšos veiklai viešinti |
| 13.6 | Paslaugos |
| 13.7 | Atviri duomenys |
| 13.8 | Asmens duomenų apsauga |
| 13.9 | Nuorodos |
| 13.10 | Dažniausiai užduodami klausimai |
| 13.11 | Konsultavimasis su visuomene |

Also required:
- **Informacijos rodyklė** (p. 28)
- **job competitions and vacancies** (p. 29)
- **site-wide keyword search** (p. 30)

### 5.3 Home page and site-wide requirements
- **p. 9, identity block** at the top: the state coat of arms and/or the LKA logo (if registered as a trademark → O18) and the institution's name. On the home page: **legal form, registered address, legal-entity code, the register holding its data, VAT code (if a VAT payer), and contacts** (phone, email, social accounts). The current footer shows the address, phone, email and code 211959040, but **not the legal form or the register**.
- **p. 9, update dates** must be shown for structure, contacts, news and the FAQ.
- **p. 9, subscription.** If news or events are shown on the home page, visitors must be able to **subscribe by email or another format**. → newsletter **and** RSS/Atom.
- **p. 9, easy-to-read and sign language.** On the home page, or in a section marked with the official easy-to-read and sign-language icons: name, address, contacts and how to subscribe, in **easy-to-read Lithuanian and Lithuanian Sign Language (video)**.
- **p. 7:** two-way contact, by email and/or a question form.
- **p. 8:** cybersecurity under the Cybersecurity Law and **Government Resolution No. 818** (2018-08-13), not No. 716 as noted earlier.
- **p. 10–11:** no commercial advertising; banners only for self-promotion or partner institutions and events.
- **p. 12, languages:**
  - all content in Lithuanian
  - **service information and the FAQ must also be in English**
  - for institutions providing public services, a **list of browser auto-translation plug-ins** next to the language switcher
- **p. 15, freshness:**
  - only current, legally valid information
  - updated as it changes, **at least every 3 months**
  - easy-to-read and sign-language information updated **at the same time**
  - foreign-language versions updated **at the same time** as the Lithuanian
- **p. 18:** published staff emails use the form `vardas.pavarde@domain`, without Lithuanian letters.

### 5.4 Section contents (summary; full checklist in `docs/compliance-480.md`)
- **16 Struktūra ir kontaktinė informacija:**
  - management structure diagram
  - head's photo, CV and performance agreement
  - **agendas** of the head and deputies
  - staff list with contacts and functions (limited by p. 17)
  - customer-service contact, hours and languages
  - units and their functions
  - commissions and working groups
- **19 Teisinė informacija:**
  - legal acts with links to TAR
  - signed agreements
  - de-identified ombudsman, state-audit and court decisions, and disciplinary offences, published **within 5 / 3 working days** and kept **≥ 1 year**
- **20¹ Pranešėjų apsauga:** who may report, how, the form under Resolution No. 1133, rights and guarantees.
- **21 Korupcijos prevencija:** action plan and results, risk analysis, positions requiring vetting, how to report, the responsible person.
- **22 Administracinė informacija:**
  - salaries per position: quarterly, **within 10 working days of the quarter start**
  - awards: quarterly
  - procurement
  - budget and financial reports
  - official cars
  - **publicity spending**: twice a year, by 15 Aug and 15 Feb
- **23 Paslaugos:**
  - services grouped as administrative, public, administered or other, with links to the e-government gateway
  - a **way for users to rate each service by voting or commenting**
  - service information also in easy-to-read and sign language
- **24 Atviri duomenys:** links to datasets on data.gov.lt and re-use conditions.
- **25 Asmens duomenų apsauga:**
  - personal-data and **video-surveillance** processing rules
  - the data-subject rights procedure and request forms
  - **DPO name and contacts**
- **27 Nuorodos:** related institutions, units and the owner (KAM).
- **27¹ DUK.**
- **27² Konsultavimasis su visuomene:** with links to "Mano vyriausybė" consultations.
- **32–35 Legal acts:** LKA acts in TAR published **within 3 working days**.

### 5.5 Accessibility (chapters V–VI)
- **Standard:** LST EN 301 549 **V3.2.1 (2021-03)** (p. 39), which is WCAG 2.1 AA. Our target of WCAG 2.2 AA exceeds it.
- **Exemptions (p. 43):**
  - office documents published before 2018-09-23
  - pre-recorded media published before 2020-09-23
  - live media
  - third-party content LKA doesn't control
  - archived content not updated since 2019-09-23

  The school exemption (p. 44) does **not** apply to LKA.
- **Accessibility statement ("atitikties paraiška"), p. 46–49:**
  - follows the EU model statement
  - reviewed **at least yearly** and after major changes
  - must include a feedback mechanism and the complaint route to the authorised institution (VSSA)
  - LKA must reply **within 10 working days**, and supply accessible alternatives **within 20 working days** (p. 50)
- **p. 58:** no commercial software required to view the site; documents in open formats (HTML, PDF).
- **p. 57:** a designated person or unit responsible for site content. **p. 59:** the head of LKA is accountable.

### 5.6 How this shapes the build
- Mandatory sections become **fixed CMS page types** with locked Lithuanian titles. Each shows a "last updated" date, and empty or not-applicable areas show the p. 14 explanation.
- The **CMS reminds** owners of time-bound items:
  - salaries quarterly and awards quarterly
  - publicity spending twice a year
  - all mandatory pages untouched for > 3 months
- When the Lithuanian page changes, the CMS flags the **English twin as out of date** (p. 15).
- **Informacijos rodyklė** is generated from the page tree at build time, alongside an HTML sitemap. **Pagefind** static search covers p. 30.
- **RSS/Atom feeds** for news and events, plus the newsletter (p. 9).
- **Service rating** (p. 23): a small, anonymous, rate-limited "Was this helpful?" vote with an optional comment, handled by the forms API.
- Easy-to-read and sign-language pages are **first-class page types**: sign-language video is self-hosted with captions and a transcript.
- The language switcher includes a list of browser translation plug-ins (p. 12), pending confirmation that p. 12's public-service clause applies.

---

## 6. Open items (owner to answer or obtain)

| # | Item | Who |
|---|---|---|
| O1 | Is SVP-602D formally approved and current? The cover's date and order number are blank in our copy. | G9 |
| O2 | May the style book PDF be committed to the public repo, or kept outside it? | Owner / G9 |
| O3 | Registration form. *Fields now known from the screenshot (§2.7).* Still open: who receives the data and how; the retention period; whether a DPIA exists; whether the form must stay on lka.lt or could move to an existing KAM system. | Admissions + DPO |
| O4 | ~~Public or private repository~~ **Resolved (D15):** it stays public, with strict hygiene. | — |
| O5 | Newsletter: which service sends it today, where the subscriber list lives, and whether consent records exist. | Owner / IT |
| O6 | CMS Made Simple MySQL dump + `uploads/` export (D6), with personal data stripped. | LKA IT |
| O7 | Official logo masters (SVG/EPS, all variants and sub-unit logos) and the official slide template. | G9 |
| O8 | Approved photo set (15–30 images) for the final design, cleared under the G2/3/5 and G9 rules. | G9 |
| O9 | Admissions facts for the "How to apply" page: dates, requirements (age, health, fitness, grades), steps. To be taken from existing lka.lt content or admissions staff, never invented. | Admissions |
| O10 | Server details: OS/version, whether Cloudflare (or another CDN/WAF) stays in front, how deployments may reach the server (CI push over SSH, or pull from a registry), backup policy, TLS certificates. | LKA IT |
| O11 | ~~Visual reference of the current site~~. **Resolved:** five desktop screenshots supplied. Phone screenshots of the homepage and admissions page would still help. | Owner |
| O12 | Integrations to confirm: `mano.lka.lt` SSO link, journal/library/conference subdomains, YouTube channel, social accounts, events calendar source. | Owner |
| O13 | ~~Text of the current Resolution 480 Description~~ **Resolved:** consolidated text supplied and read (§5). (version since 2026-03-01). Either open https://www.e-tar.lt/portal/lt/legalAct/TAR.3FB3953EFFDC/asr in a browser and save it as PDF or text into `docs/legal/`, or have LKA legal provide its checklist. Original request: save the act into `docs/legal/` or obtain LKA legal's checklist. | — |
| O14 | Who at LKA is responsible for site content (p. 57), the accessibility statement and the 3-month updates. | LKA |
| O15 | **Does p. 3 ¶2 require LKA to publish the mandatory information on the "Mano vyriausybė" portal (lrv.lt)?** This depends on whether LKA is "authorised to perform public administration". If yes, the mandatory sections move off lka.lt and the sitemap changes. | LKA legal |
| O16 | Does the public-service exemption (p. 3 ¶7) remove "Teisinė informacija" (13.2) for LKA? Does p. 12 (English for services, translation-plug-in list) apply? Recommendation: keep "Teisinė informacija" anyway, since the current site has "Teisiniai dokumentai". | LKA legal |
| O17 | The p. 17 list of positions whose contacts and functions are **not published** for national-security reasons. This drives what the staff directory shows. | LKA commandant's office / G2 |
| O18 | Is the LKA logo registered as a trademark with the State Patent Bureau (p. 9)? If not, the state coat of arms may be needed in the header. | G9 / legal |
| O19 | Which of LKA's activities count as "paslaugos" (p. 23)? Probably studies, admissions, courses, library and document requests. Who answers service ratings? | LKA |
| O21 | Contact form: who answers messages and holds the private key that decrypts them; how long messages are kept; which address gets the "new message" notice. The form stays switched off until this is known. | Owner + DPO |
| O20 | Who holds the **private key** that decrypts registrations (`docs/forms.md`), and where its backup is kept. If it is lost, stored registrations cannot be read. | Admissions + IT |

---

## 7. Next step

Stack: `docs/stack-proposal.md`. Sitemap: `docs/sitemap.md`. Both approved (D13, D14). Next: build the visual direction options as coded pages, with screenshots in `docs/design/`.
