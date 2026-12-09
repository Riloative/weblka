# Content migration

Moving the content of the current lka.lt into the new site's CMS. **Status: crawled (2026-12-04) and extraction built; mapping and import not started.** Two possible sources:

1. **The old CMS's database export** plus its `uploads/` folder (open item O6, from LKA IT). Preferred: complete, structured, includes pages nothing links to.
2. **A crawl of the public site**, described here. It gets what a visitor can see.

## Crawling the public site

The site's protection refuses automated readers from outside, so the crawl is run from a computer the site answers normally (the staging server). The tool does **not** try to get around a bot challenge: if it meets one it stops, and the right fix is to ask whoever manages the protection to allow that computer's address.

```bash
python3 tools/crawl-old-site.py            # pages; result in ~/lka-crawl
python3 tools/crawl-old-site.py --files    # afterwards: documents and images too
```

- One request a second, one at a time, `robots.txt` obeyed, an honest name in each request. A few thousand pages take about an hour per 3,600.
- At the end it says how many addresses it skipped and why. If `robots.txt` keeps it out, the site's owner may decide to run it with `--ignore-robots`; that file is a request to crawlers, not an access control.
- Can be stopped with Ctrl+C and run again; it carries on.
- Needs only Python 3; nothing is installed.

What it writes (in `~/lka-crawl`, readable by its owner only):

| File | Contents |
|---|---|
| `pages.jsonl` | one line per address visited: status, title, redirect target, links found |
| `pages/` | each page exactly as received |
| `files.jsonl` | every document and image the pages refer to, and where it was found |
| `files/`, `files-done.jsonl` | the downloaded files (only with `--files`) |

**The result holds whatever the public site holds, including names, contacts and photos of people.** It must never be committed to this (public) repository. Delete it when migration is done.

## What the crawl found (2026-12-04)

1,328 addresses visited, 1,213 pages saved. The old site runs on CMS Made Simple.

| What | About |
|---|---|
| News stories, Lithuanian, 2023 to 2026 | 340 |
| Events | 85 |
| News stories, English | 20 |
| Standalone pages (74 of them photo galleries) | 540 |
| Old static archives under `uploads/` (historical statutes, officer portraits) | 105 |
| Addresses that answer "not found" on the old site itself | 97 |
| Documents (PDF, Word) | 910 |
| Images | 12,300 originals; the other 24,000 listed are resized copies |

About 78 addresses under the English journal section are the old system's error pages, not content.

## Extracting the content

```bash
python3 tools/extract-old-site.py          # reads ~/lka-crawl, fetches nothing
```

It writes `~/lka-crawl/extracted/content.jsonl` (one line per page with content) and `report.txt` (counts; what was left out and why; the same text found at two addresses). For each page: address, language, kind (home, news, event, news-list, page, gallery, publications, archive), title, date, breadcrumb, section menu, and the text as plain blocks (headings, paragraphs, lists, tables, images, videos) with the old layout, styling and navigation removed. Full-size pictures are listed instead of thumbnails. E-mail addresses that the old site scrambles against harvesting are restored to what a visitor's browser shows.

It also writes two lists of file addresses: `files-needed.txt` (documents, and the pictures used in news, events and pages) and `files-galleries.txt` (pictures that appear only in photo galleries). To download the first:

```bash
python3 tools/crawl-old-site.py --ignore-robots --files-list ~/lka-crawl/extracted/files-needed.txt
```

Files land in `~/lka-crawl/files/`, with `files-done.jsonl` saying which address became which file. It can be stopped and run again.

The format is described at the top of the tool. Tests: `python3 -m unittest discover -s tools -p 'test_*.py'` (they use made-up pages only).

`extracted/` holds names and contact details, like the rest of the crawl folder: never commit it.

## What the extraction found (2026-12-04)

1,072 pages with content, 1.85 million characters of text.

| Kind | Pages | Where it goes in the new site |
|---|---|---|
| News stories (LT 339, EN 20), all dated | 359 | News, imported as they are; category assigned by rule, then checked |
| Events, all dated | 76 | Events |
| Standalone pages, Lithuanian | 227 | Mapped one by one to the approved sitemap (below) |
| Standalone pages, English | 71 | The curated English subset (D10) |
| Photo galleries (LT 118, EN 99; mostly the same pictures twice) | 217, with 7,842 pictures | Owner to decide: see open question |
| Old static archives (statutes 1919 to 1940, officer portraits) | 106 | Kept as an archive; not rebuilt page by page |
| List pages, journal lists, the two home pages | 16 | Not imported: the new site generates its own |

Files the content uses, without galleries: 4,351 pictures and 835 documents.

How the old sections fall into the new sitemap (`docs/sitemap.md`):

| Old section | New place |
|---|---|
| Stojantiesiems: Kodėl LKA, Kaip įstoti, Pasiruošk atrankai, Ką studijuosi and its sub-pages, Kuo būsi | Stojantiesiems and its sub-pages |
| Tarnyba LK | Stojantiesiems → Tarnyba Lietuvos kariuomenėje |
| Nuolatinės, ištęstinės bakalauro studijos; magistrantūra (2 programmes); doktorantūra | Studijos → studijų programos, doktorantūra |
| Kariniai kursai (6), užsienio kalbų kursai | Studijos → karininkų kursai, kalbų kursai |
| Erasmus+, tarptautiškumas, dvišalis bendradarbiavimas | Studijos → tarptautinės studijos; Apie → bendradarbiavimas |
| Mokslinė/ekspertinė veikla, 5 mokslo grupės, projektai ir tyrimai, podoktorantūra, konferencijos | Mokslas and its sub-pages |
| Skaitantiems: leidiniai, „Kariūnas“, „Mūsų žinynas“, mokslo žurnalai, talpykla, biblioteka (12 pages) | Mokslas → leidiniai, žurnalai, talpykla, biblioteka |
| Strategija, istorija, bendradarbiavimas, akreditacija, studijų ir veiklos kokybė, akademinė etika, lygios galimybės, alumnams | Apie LKA and its sub-pages |
| Struktūra, kontaktai, about 40 short pages of one unit or one person each | Struktūra ir kontaktinė informacija (13.1), as one structured list; waits for O17 |
| Korupcijos prevencija (14 sub-pages) | Korupcijos prevencija (13.4); Pranešėjų apsauga becomes its own section (13.3¹) |
| Teisinė bazė | Teisinė informacija (13.2) |
| Finansinės ataskaitos (152 documents), viešieji pirkimai | Administracinė informacija (13.5) |
| Duomenų apsauga, privatumo ir slapukų politika | Asmens duomenų apsauga (13.8) |
| D.U.K., nuorodos, karjera (3 pages) | DUK (13.10), Nuorodos (13.9), Karjera |
| Videoteka (3 years; 29 different videos with a recoverable title) | Naujienos → Videoteka: a list by year (`apps/web/src/content/videos.json`); a video plays on the page after a click, and nothing from YouTube loads before that |

Most of these new sub-pages do not exist yet. They are being built section by section as text pages in the repository (`apps/web/src/content/pages/`, decision of 2026-12-04), without pictures and documents for now. Each file lists the old addresses it replaces in `sources`; the redirect list will be made from those.

Done so far: Stojantiesiems → entry requirements on the section's main page, Kodėl LKA, Pasiruošk atrankai ir studijoms, Kariūno gyvenimas, Tarnyba Lietuvos kariuomenėje, Studijų nutraukimas; Studijos → Nuolatinės bakalauro studijos → Universitetinės studijos, Gynybos studijos, Gynybos technologijos, Karinė lyderystė, Karinis rengimas; Studijos → Kariams ir KAM darbuotojams (now a section list) → Ištęstinės bakalauro studijos, Magistrantūra (Gynybos studijos, Karinė diplomatija), Doktorantūra, Karininkų kursai (six courses on one page), Užsienio kalbų kursai; Studijos → Tarptautinės studijos ir „Erasmus+“; Apie LKA → Strategija, Istorija, Akreditacija, Studijų ir veiklos kokybė, Akademinė etika, Lygios galimybės, Alumnams, Bendradarbiavimas, Parama krašto apsaugos sistemai ir visuomenei; Studijos → Jaunesniųjų karininkų vadų mokymai; Mokslas → Mokslinė veikla, Mokslo grupės, Projektai, Podoktorantūra, Konferencijos, Žurnalai, Leidiniai, Biblioteka.

Stojantiesiems is now complete as far as the old site goes. Not available there as text: the competitive score (a picture), additional points (empty), Tėvams and the cadet stories (no such pages), Kuo būsi (pictures only).

English subset so far: every page that has Lithuanian text also has English text (51 pages). About: Strategy, History, Accreditation, Quality, Academic ethics, Equal opportunities, Alumni, Cooperation, Support to the defence system and society. Admissions: Why LKA, Prepare, Cadet life, Service in the Lithuanian Armed Forces, Leaving the studies. Studies: International studies and Erasmus+, University studies, Defence Studies, Defence Technologies, Military leadership, Military training, Junior officer command training, and the pages for soldiers and defence staff (part-time bachelor's, master's and its two programmes, doctoral studies, officer courses, foreign language courses). Research: all eight pages. Legally required sections with text: Structure and contacts, Legal information, Whistleblower protection, Corruption prevention, Administrative information, Personal data protection, Frequently asked questions, Careers. Still Lithuanian only because they have no text in either language: For parents, Stories, For the community, Areas of activity, Open data, Links, Public consultation; easy-to-read and sign language pages are Lithuanian by nature. Project titles use LKA's own English wording from the old site where it exists; names of study programmes, subjects, courses, units and bodies are our translations and are marked on the pages for LKA to confirm. Links to laws and to Lithuanian-only outside pages say so. Course abbreviations (BVK, VDKK and so on) are kept in Lithuanian. The English text is our translation of the adapted Lithuanian page, not a copy of the old English site, whose pages are partly machine-translated and carry mistakes; its wording was used for terms. LKA has to review it.

The legally required sections (Resolution 480) can also show text kept in the repository until editors write them in the CMS. Filled from the old site: Struktūra ir kontaktinė informacija, Teisinė informacija, Pranešėjų apsauga, Korupcijos prevencija, Administracinė informacija, Asmens duomenų apsauga, Dažniausiai užduodami klausimai, Karjera. Job advertisements and the old site's cookie policy were not brought over (the first are dated news, the second describes the old site).

The CMS editor has tables since 2026-12-08 (`docs/cms.md`), so old tables can be kept as tables.

Library resources (2026-12-08): the old site's nine resource pages (search, subscribed and open-access databases, electronic periodicals, e-books, useful links, study aids, the Commandant's reading list, virtual exhibitions) are one page, Mokslas → Biblioteka → Bibliotekos ištekliai. Left out on purpose: the sign-up links for 15min and Verslo žinios and the trial link for ProQuest Dissertations, because those addresses contain the academy's subscription codes and this repository is public (the page says to ask the library); PDF lists and instructions (documents are not brought over yet); a named librarian's e-mail address (the library's general address is given); two open-access links that used insecure addresses; and the two exhibitions the library kept as files on the old site.

Videoteka (2026-12-08): authors' names are left out and one title that named a cadet is worded without the name. The old 2024 page showed four titles and one video; the video is listed under the title that stood next to it, the other three titles had no video to go with. A video listed twice in 2025 is listed once.

Open question for the owner: **photo galleries**. 7,842 pictures of events since 2020, nearly all showing identifiable people, with no captions or descriptions. Options: bring none (news stories already carry their own pictures); bring a selection; bring all. They also fall under the photo approval (O8).

## What happens with the content afterwards

Owner's instruction (2026-12-04): the new site is the final product. Old content is **adapted** to it, not copied across: structure, headings, order, length and presentation may change to fit the new design and good practice. Facts may not change.

- Each old page is mapped to its place in the new sitemap (`docs/sitemap.md`); the old site is not mirrored.
- Content is imported into the CMS **as drafts**. Someone at LKA approves each piece before it is published.
- Staff details and photos of identifiable people wait for the non-publication list (O17) and photo approvals (O8).
- Facts on key pages (admissions) are confirmed by the people who own them (O9).
- The old page addresses are in the redirect list (`docs/redirects.md`); news, event, gallery and file addresses are added as each is imported.

## Importing news, events, pictures and documents

Built on 2026-12-08 and tried on a throwaway CMS: 338 stories and 65 events arrive as drafts in about 15 seconds; a second run adds nothing.

1. **Make the import file** (anywhere the crawl folder is; the file must stay out of the repository):
   `python3 tools/make-cms-import.py <crawl>/extracted/content.jsonl -o cms-import.json`
   It prints what it did: how many stories, events, pictures and documents, which pages get documents, what was left out, what happened to links.
2. **Create the import account.** In the CMS, as administrator: new user, role "Autorius", tick "Enable API key", save, copy the key. An author can create drafts and cannot publish.
3. **Load it** on the server: `deploy/scripts/import-content.sh cms-import.json` (add `--dry-run` first to see the counts). It asks for the key and runs the loader inside the CMS container. Against a CMS on your own machine: `CMS_IMPORT_KEY=… node tools/cms-import.mjs http://localhost:3100 cms-import.json`.
4. **Pictures and documents** (2026-12-09). First download the files, where the old site can be reached: `python3 tools/crawl-old-site.py --ignore-robots --files-list <crawl>/extracted/files-needed.txt` (about 4,350 pictures and 835 documents; it can be stopped and run again). Then load them from the crawl folder: `deploy/scripts/import-content.sh cms-import.json --files <crawl>` (add `--dry-run` first: it says how many files it would upload and how many the crawl folder does not have). It can be run before or after the text import, and again whenever more files have been downloaded: a file is uploaded once, and a story that already has a picture is left alone. Thousands of pictures take a while, because the CMS re-encodes each one. Against a CMS on your own machine: add `--files <crawl>` to the `node tools/cms-import.mjs` command.
5. **Afterwards** switch off the import account's API key or delete the account.

**Videos.** The same loader takes the video list: `deploy/scripts/import-content.sh ../apps/web/src/content/videos.json` loads the previous site's 29 videos into "Vaizdo įrašai" as drafts, in the order of the file, with the English titles that exist. Videoteka keeps showing the list from the repository until the first video is published in the CMS; from then on it shows only what is published there, so publish all the imported videos together.

What the import does and does not do:

- **Pictures** (3,604 in 332 stories and 25 events). A story's first picture becomes its main picture, the rest its gallery below the text (at most 60). The CMS re-encodes every picture, which removes camera and location data. The old site described almost none of its pictures, so each carries the headline and its number as alternative text until an editor writes a real one, and the consent box is not ticked. **Photos of identifiable people still need the owner's approval (O8) before a story is published.**
- **Documents in stories** (22). Added at the end of the story's text as document links.
- **Documents of pages** (609 on 24 pages; most on Leidiniai, 323, and Administracinė informacija, 173). Each goes to "Dokumentai" with the address of its new page and the heading it stood under, **not listed**. An approver or administrator checks them and ticks "Paskelbtas puslapyje" (several at once: select rows in the list and edit them together). Titles are the old link's line of text; some are cut, repeated or bare and need tidying.
- **Left out:** Word files (14), documents linked as "CV" (85), pictures inside old text pages, the photo galleries (open question above), videos (they have their own list).
- **A published story is not changed:** it gets a new draft with the pictures, which an approver publishes.
- **Lithuanian only.** The 20 old English stories are not imported: they cannot be matched to their Lithuanian stories by program, and the CMS holds English as a version of a Lithuanian story.
- **Drafts.** Nothing is published. An approver reviews and publishes each one; stories that will not be kept are deleted.
- **The address part stays the same** as on the old site, so the web server redirects every old story address by one pattern (`docs/redirects.md`). Do not change the slug of an imported story.
- **Introduction.** The opening sentences of the first paragraph, at most 400 characters; the text continues where the introduction stops.
- **Category.** Every story gets "Akademija": the old site had no categories. Change it when reviewing.
- **Events** carry a day but no time on the old site. They start at 00:00, which the website shows as the day only.
- **Links** to old pages lead to the matching new page; where there is none the words stay and the link is dropped. Links to other websites are kept.
- One old event has no text and is skipped.
