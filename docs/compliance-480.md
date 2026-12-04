# Resolution No. 480 compliance checklist

Source: the Description (*Aprašas*) to Government Resolution No. 480, consolidated version in force since **2026-03-01** (canonical copy: https://www.e-tar.lt/portal/lt/legalAct/TAR.3FB3953EFFDC/asr).
Applicability questions are open items O15–O19 in `docs/discovery.md`.

**Who acts on each item:**
- **Build:** the site provides it.
- **Content:** LKA must supply or maintain it.
- **Legal:** depends on an LKA legal decision.

**Status** is updated as phases complete.

| Point | Requirement | Owner | How the new site meets it | Status |
|---|---|---|---|---|
| 3 ¶2 | Some subordinate budget institutions must publish the mandatory information on "Mano vyriausybė" | Legal | Decide O15; sitemap adapts | Open |
| 3 ¶7 | Institutions providing public services are exempt from 13.2 | Legal | Decide O16; default is to keep 13.2 | Open |
| 5 | Three-click rule (recommendation) | Build | Every mandatory area is ≤ 3 clicks from home (sitemap rule) | Planned |
| 6 | Domain derived from the institution's name | — | `lka.lt` complies | OK |
| 7 | Structured, regularly updated; two-way contact | Build + Content | Contact page with emails and a question form (forms API) | Planned |
| 8 | Cybersecurity Law + Resolution No. 818 | Build + IT | Static public site, isolated CMS, hardening phase, OWASP ASVS checklist; IT to map onto LKA's cybersecurity documents | Planned |
| 9 | Home-page identity: coat of arms and/or registered logo, name, legal form, address, entity code, register, VAT code, contacts | Build + Content | Header logo + name; footer identity block on every page. **Legal form and register are missing today** (O18 for the logo) | Planned |
| 9 | Update dates for structure, contacts, news, FAQ | Build | "Atnaujinta" date on every page, from the CMS | Planned |
| 9 | Subscription to news/events by email or other format | Build | Newsletter (O5) + RSS/Atom feeds | Planned |
| 9 | Easy-to-read and sign-language information, marked with official icons | Build + Content | Dedicated page types; header icons; self-hosted captioned LSL video | Planned |
| 10–11 | No commercial advertising; self-promotion banners only | Content | Editorial guide | Planned |
| 12 | All content in Lithuanian; services and FAQ also in English; translation plug-in list next to the language switcher | Build + Content | Curated EN includes services and FAQ; plug-in list in the switcher (pending O16) | Planned |
| 13 | Mandatory sections, exact names, headings ≤ 4 meaningful words | Build | Locked page types in the CMS | Planned |
| 14 | Sections may be added, not removed; explain non-applicable areas | Build + Content | A "not applicable, because…" text field on each locked page | Planned |
| 15 | Valid information only; updated ≥ every 3 months; easy-to-read, sign-language and foreign versions updated at the same time | Build + Content | CMS staleness report; the EN twin is flagged when LT changes | Planned |
| 16.1–16.9 | Structure diagram, head's photo/CV/agreement, agendas, staff list and functions, customer service (hours, languages), units, subordinate bodies, commissions | Content | Structured CMS collections (people, units, agendas) with per-field visibility | Planned |
| 17 | National-security limits on publishing staff information | Legal | Respect the O17 list; staff records carry a "do not publish" flag that is on by default | Open |
| 18 | Staff email format `vardas.pavarde@…` | Content | Editorial guide | — |
| 19.1–19.6 | Legal acts with TAR links; legislative drafts (via TAIS); studies; violations (de-identified, within 5 / 3 working days, kept ≥ 1 year); ex post evaluation | Content | Document collection with publish and retention dates; CMS warns before removing anything younger than 1 year | Planned |
| 20 | Veiklos sritys | Content | Page type | Planned |
| 20¹ | Pranešėjų apsauga: who, how (Res. 1133 form), channels, rights, legal links | Content | Page type | Planned |
| 21 | Korupcijos prevencija content | Content | Page type + documents | Planned |
| 22.1–22.10 | Nuostatai, planning documents, salaries (quarterly, within 10 working days), awards (quarterly), procurement, budget and financial reports, business supervision, official cars, publicity spending (by 15 Aug / 15 Feb) | Content | Page types + documents; **CMS deadline reminders** | Planned |
| 23 | Services list with e-government links; **user rating by vote/comment**; easy-to-read/sign-language service information | Build + Content | Services page type; anonymous rate-limited rating via the forms API (O19) | Built: one rating for the services page; per-service ratings once O19 is answered |
| 24 | Atviri duomenys (data.gov.lt links, re-use terms, fees) | Content | Page type | Planned |
| 25 | Personal-data rules, video-surveillance rules, rights procedure, request forms, DPO contacts | Content | Page type; site privacy policy and cookie notice live here too | Planned |
| 26 | Online requests and complaints (optional) | Build | Contact form | Built: contact form, switched off until O21 is answered |
| 27 | Nuorodos (related institutions, KAM) | Content | Page type | Planned |
| 27¹ | DUK | Content | FAQ page type (LT + EN), structured data | Planned |
| 27² | Konsultavimasis su visuomene (links to Mano vyriausybė consultations) | Content | Page type | Planned |
| 28 | Informacijos rodyklė | Build | Generated from the page tree at build time | Planned |
| 29 | Job competitions and vacancies | Content | "Karjera" page/collection | Planned |
| 30 | Site-wide keyword search | Build | Pagefind static index, LT + EN | Planned |
| 32–35 | LKA legal acts published within 3 working days of TAR | Content | Document workflow; editorial guide | Planned |
| 36–40 | Accessibility per LST EN 301 549 V3.2.1 | Build | Target WCAG 2.2 AA; axe in CI; manual screen-reader passes | Planned |
| 41–43 | Disproportionate-burden and content exemptions | Build + Content | Listed in the accessibility statement where used (e.g. pre-2018 PDFs) | Planned |
| 46–49 | Accessibility statement on the EU model; reviewed yearly; feedback channel; VSSA complaint route; reply within 10 working days | Build + Content | Statement page + feedback form; annual review reminder | Planned |
| 50 | Accessible alternatives supplied within 20 working days | Content | Process in the editors' guide | — |
| 57, 59 | Designated responsible person/unit; head accountable | Content | O14 | Open |
| 58 | No commercial software needed; documents in open formats | Build + Content | HTML first; PDFs tagged; no proprietary viewers | Planned |
