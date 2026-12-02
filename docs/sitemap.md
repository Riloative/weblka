# Draft sitemap and information architecture

Status: **APPROVED by the owner on 2026-12-02 (D14)**; to be refined after the content inventory. It is built from three sources:
- the current navigation, confirmed in the screenshots
- the brief's audiences
- the mandatory structure of Resolution 480 (p. 13)

The full content inventory comes after the CMS Made Simple export (O6). Items marked **NEW** are pages the current site doesn't have. Their copy will be drafted for review, and any facts will come from LKA.

## Principles
1. **Tasks over org chart.** The applicant journey is the first top-level item and is never buried under institutional pages.
2. **One persistent primary action:**
   - **"Registruokis atrankai"** while registration is open
   - **"Kaip stoti"** otherwise, switched by dates set in the CMS (D7)
3. **Every audience self-selects in one tap** from the homepage.
4. **Resolution 480 sections:**
   - their exact names
   - ≤ 3 clicks from any page: in the "Apie LKA" menu panel *and* in the footer
   - their own short URLs
5. **Menu labels** are ≤ 4 meaningful words (p. 13).
6. **URLs:**
   - Lithuanian slugs without diacritics at the root
   - English under `/en/` with English slugs
   - every old URL 301-redirected (map built from the DB export)

## Global elements
- **Utility bar:**
  - Paieška
  - Lengvai suprantama kalba *(official icon)*
  - Gestų kalba *(official icon)*
  - Informacijos rodyklė
  - LT | EN
  - Prisijungti → `mano.lka.lt` (SSO, external)
- **Primary navigation (5 + contacts):** Stojantiesiems · Studijos · Mokslas · Apie LKA · Naujienos · Kontaktai
- **Persistent CTA:** "Registruokis atrankai" or "Kaip stoti"
- **Footer:**
  - p. 9 identity block: logo + name, legal form, address, legal-entity code, register, contacts, social links
  - all p. 13 sections
  - accessibility statement, privacy, cookie settings
  - RSS, newsletter
  - "Atnaujinta" date

## Tree (Lithuanian, with EN equivalent where one exists)

```
/                                   Pradžia                              → /en/
│
├─ /stojantiesiems                  Stojantiesiems (hub)                  → /en/admissions
│   ├─ /kodel-lka                   Kodėl LKA                    NEW      → /en/admissions/why-lka
│   ├─ /kaip-stoti                  Kaip stoti (4 žingsniai su datomis)
│   │     1 Atranka · 2 Sveikatos patikra · 3 Prašymas studijuoti · 4 Kvietimas studijuoti
│   ├─ /registracija                Registracija atrankai (forma)        [primary CTA]
│   ├─ /reikalavimai                Reikalavimai stojantiesiems
│   ├─ /konkursinis-balas           Konkursinis balas ir papildomi balai
│   ├─ /pasiruosimas                Pasiruošk atrankai ("Pasiruošk ir dalyvauk")
│   ├─ /kariuno-gyvenimas           Kariūno gyvenimas            NEW (life, day, housing, pay/benefits)
│   ├─ /karjera-po-studiju          Karjera po studijų (rank, service, career)
│   ├─ /istorijos                   Kariūnų ir absolventų istorijos   NEW
│   ├─ /tevams                      Tėvams                       NEW (legitimacy, safety, prospects)
│   ├─ /tarnyba-lk                  Tarnyba Lietuvos kariuomenėje  (was top-level "Tarnyba LK")
│   └─ /duk-stojantiesiems          DUK stojantiesiems
│
├─ /studijos                        Studijos (hub)                        → /en/studies
│   ├─ /studiju-programos/[slug]    Studijų programos (bakalauras, magistrantūra; nuolatinė, ištęstinė)
│   ├─ /doktorantura                Doktorantūra                          → /en/studies/doctoral
│   ├─ /kariams                     Kariams ir KAM darbuotojams (landing: part-time, master's, doctorate, courses)
│   ├─ /karininku-kursai            Karininkų kursai (VDKK, VJŠKK, OPŠKK)
│   ├─ /kalbu-kursai                Kalbų kursai
│   ├─ /tarptautines-studijos       Tarptautinės studijos ir Erasmus+     → /en/studies/international
│   └─ /bendruomenei                Kariūnams ir darbuotojams (quick links: mano.lka.lt, library, schedules)
│
├─ /mokslas                         Mokslas (hub; replaces "Skaitantiems")  → /en/research
│   ├─ /moksline-veikla             Mokslinė ir ekspertinė veikla
│   ├─ /mokslo-grupes/[slug]        Mokslo grupės
│   ├─ /zurnalai                    Akademiniai žurnalai (→ journal subdomains)  → /en/research/journals
│   ├─ /leidiniai                   LKA leidiniai
│   ├─ /talpykla                    Talpykla (→ repository)
│   ├─ /biblioteka                  Biblioteka (→ library)
│   └─ /konferencijos               Konferencijos (→ conference sites)
│
├─ /apie                            Apie LKA (hub)                        → /en/about
│   ├─ /strategija                  Strategija (misija, vizija, kariūno credo; infographic as accessible HTML)
│   ├─ /istorija                    Istorija (nuo 1919 m. Karo mokyklos)  → /en/about/history
│   ├─ /vadovybe                    Vadovybė                              → /en/about/leadership
│   ├─ /bendradarbiavimas           Bendradarbiavimas ir partneriai      → /en/about/partners
│   ├─ /akreditacija                Akreditacija
│   ├─ /akademine-etika             Akademinė etika
│   ├─ /lygios-galimybes            Lygios galimybės
│   ├─ /alumni                      Alumnams
│   ├─ /karjera                     Karjera LKA (konkursai, laisvos darbo vietos — p. 29)
│   │
│   │   ── Institucinė informacija (Resolution 480, p. 13; exact names) ──
│   ├─ /struktura-ir-kontaktai      Struktūra ir kontaktinė informacija (13.1)  → /en/contacts
│   ├─ /teisine-informacija         Teisinė informacija (13.2; pending O16)
│   │     teisės aktai · teisės aktų projektai · tyrimai ir analizės ·
│   │     teisės aktų pažeidimai · ex post vertinimas
│   ├─ /veiklos-sritys              Veiklos sritys (13.3)
│   ├─ /praneseju-apsauga           Pranešėjų apsauga (13.3¹)
│   ├─ /korupcijos-prevencija       Korupcijos prevencija (13.4)
│   ├─ /administracine-informacija  Administracinė informacija (13.5)
│   │     nuostatai · planavimo dokumentai · darbo užmokestis · paskatinimai ir apdovanojimai ·
│   │     viešieji pirkimai · biudžeto vykdymo ataskaitų rinkiniai · finansinių ataskaitų rinkiniai ·
│   │     ūkio subjektų priežiūra · tarnybiniai lengvieji automobiliai · lėšos veiklai viešinti
│   ├─ /paslaugos                   Paslaugos (13.6; with rating)        → /en/services
│   ├─ /atviri-duomenys             Atviri duomenys (13.7)
│   ├─ /asmens-duomenu-apsauga      Asmens duomenų apsauga (13.8; incl. privacy policy, cookies)  → /en/privacy
│   ├─ /nuorodos                    Nuorodos (13.9)
│   ├─ /duk                         Dažniausiai užduodami klausimai (13.10)  → /en/faq
│   └─ /konsultavimasis             Konsultavimasis su visuomene (13.11)
│
├─ /naujienos                       Naujienos (archive, filters by year and topic)  → /en/news (selected)
│   ├─ /naujienos/[metai]/[slug]    Naujiena
│   ├─ /renginiai                   Renginių kalendorius (+ /renginiai/[slug])  → /en/events
│   ├─ /galerijos                   Fotogalerijos (+ /galerijos/[slug])
│   ├─ /videoteka                   Videoteka (click-to-load YouTube)
│   ├─ /spaudai                     Žiniasklaidai (press contacts, logos)   NEW  → /en/press
│   └─ /naujienlaiskis              Naujienlaiškis (3 lists) + RSS
│
├─ /kontaktai                       → alias of /struktura-ir-kontaktai (short path for the nav)
│
└─ Utility / legal
    ├─ /paieska                     Paieška (Pagefind)                    → /en/search
    ├─ /lengvai-suprantama-kalba    Lengvai suprantama kalba (p. 9, 23)
    ├─ /gestu-kalba                 Gestų kalba (p. 9, 23; LSL video + captions)
    ├─ /informacijos-rodykle        Informacijos rodyklė (generated, p. 28)  → /en/site-index
    ├─ /prieinamumas                Prieinamumo (atitikties) paraiška (p. 46)  → /en/accessibility
    └─ /slapukai                    Slapukų nustatymai (only if any consent-requiring tool remains)
```

## Homepage: content order (structure only; the design comes later)
1. **Purpose hero:** who LKA is in one sentence, the primary CTA, and a secondary "Kaip stoti" link. Poster image; any video lazy-loaded and pausable.
2. **Audience entry points** (one tap each):
   - Stojantiesiems
   - Tėvams
   - Kariams ir KAM darbuotojams
   - Mokslas ir partneriai
   - Žiniasklaidai
   - Kariūnams ir darbuotojams
3. **The path to admission:** 4 steps with this year's dates (from the CMS; never hard-coded).
4. **Proof:** degree + lieutenant rank, cadet and graduate stories, key facts supplied by LKA.
5. **News and events:** the latest three news items, the next events, RSS + newsletter (p. 9).
6. **Research and partners highlight.**
7. **Footer identity block** (p. 9).

## Curated English scope (D10)
- Home
- Admissions: international and Erasmus+
- Studies: programmes, doctoral, international
- Research: journals, groups
- About: history, leadership, partners
- News (selected) and events
- Press
- Contacts
- **Services and FAQ** (required in English by p. 12)
- Accessibility, privacy, search, site index

The language switcher goes to the twin page, or to the nearest English section with a short notice.

## Changes from today's structure (for your attention)
| Today | Proposed | Why |
|---|---|---|
| Studijuojantiems (external login only) | "Prisijungti" in the utility bar + a "Kariūnams ir darbuotojams" quick-links page | A top-level item that is only a login link wastes the most valuable navigation slot |
| Kariams/darbuotojams (top level) | "Studijos" hub + a `/kariams` landing page and homepage tile | Studies are one topic for every audience; serving soldiers still get a one-tap entry |
| Skaitantiems | "Mokslas" | Covers research, journals, publications and library in the academic register |
| Tarnyba LK (top level) | Under Stojantiesiems: "Tarnyba Lietuvos kariuomenėje" | It answers the applicant's "what happens after" question |
| Mandatory sections scattered in "Apie LKA" and the footer | One "Institucinė informacija" group, exact names, also in the footer | VSSA's most common findings are names that differ from the act and content in the wrong section |
| Sitemap icon | "Informacijos rodyklė" (p. 28) + HTML sitemap | The legal requirement |
