# CMS (`apps/cms`)

Payload 3 on PostgreSQL. Editors write news, events and page texts here in Lithuanian and English; the website
build reads what is **published** and turns it into static pages. The CMS is **internal**: it is never reachable
from the internet, and the public site keeps working when the CMS is switched off.

For editors there is a separate guide: `docs/editor-guide.md`.

## What is in it

| Collection | Holds | Drafts and scheduling |
|---|---|---|
| Naujienos (`news`) | headline, slug, date, category, introduction, image, text; LT required, EN optional | yes |
| Renginiai (`events`) | title, start/end, location, summary, image, description | yes |
| Vaizdo įrašai (`videos`) | title (LT required, EN optional), YouTube link (stored as the video's id, each video once), year | yes |
| Puslapiai (`pages`) | the text of the site's fixed pages, including the 13 institutional sections | yes |
| Nuotraukos (`media`) | images with alternative text, credit and a consent tick | no |
| Dokumentai (`documents`) | PDF files | no |
| Naudotojai (`users`) | people and the build account | no |

Pages are a **fixed set**. Their addresses and names come from the website's route table (the institutional names
are fixed by Resolution 480); editors fill in content but cannot add, rename or move a page.

## Roles (draft → review → publish, D5)

| Role | Can |
|---|---|
| Autorius (`author`) | create and edit drafts in both languages; propose changes to published items |
| Vertėjas (`translator`) | edit the English version only |
| Tvirtintojas (`approver`) | everything an author can, plus publish, schedule, unpublish and delete |
| Administratorius (`admin`) | everything, plus users and the fixed page set |
| Svetainės generatorius (`builder`) | not a person: reads published content through an API key, nothing else |

How the rules are enforced:

- **Publishing is checked against the outcome.** A hook records whether the live document is published before a change and compares after it. If someone without the right changed what the public sees, the whole change is rolled back. This also covers scheduled publishing, which runs with the rights of whoever scheduled it.
- **Nobody reads without signing in.** There is no anonymous access to any collection.
- **Nobody can raise their own role.** Only administrators set roles.
- All of this is tested against a real database (`apps/cms/tests/cms.test.ts`).

## Images

Every upload is re-encoded to WebP on arrival and resized to at most 2560 px, with 480/960/1600 px variants.
Re-encoding **removes EXIF and GPS data**; the original camera file is never stored (tested). SVG is refused.
Editors must tick a box confirming consent when identifiable people are shown.
Stories and events have a main picture and a gallery ("Daugiau nuotraukų", up to 60), shown as a grid below the text; a click opens a viewer on the page (`apps/web/src/scripts/gallery.ts`).

## Documents

PDF only. A document reaches the website in two ways: an editor places it in a text, or it is listed on a page.
For the second, the document names the page by its Lithuanian address ("Rodyti puslapyje", e.g. `/administracine-informacija/`) and optionally a group; the page then shows a "Dokumentai" section with the groups as subheadings, the most recently added document first.
A document is listed only when "Paskelbtas puslapyje" is ticked, and only approvers and administrators can tick it (field-level access, tested): listing is publishing.
The English page shows only documents that have an English title.

## How content reaches the website

1. An approver publishes (or a scheduled time arrives; the queue is checked every minute).
2. The CMS calls the build hook (`CMS_BUILD_HOOK_URL`), if one is configured.
3. The build runs with `CMS_URL` and `CMS_API_KEY` set. `apps/web/src/lib/cms.ts` fetches published content; rich text is converted to HTML by an allowlist serializer that escapes all text and refuses unsafe links (`apps/web/src/lib/richtext.ts`).
4. If the CMS cannot be reached, **the build fails** and the current site stays as it is.

Without `CMS_URL` the site builds with sample news, marked as samples and `noindex`.

**Connected:** videos (Videoteka shows the videos published in the CMS, newest year first and the most recently added first within a year; until the first video is published there, the list in `apps/web/src/content/videos.json` is shown), news (list, articles, home page, RSS, search, lead photo), events (`/renginiai/`: upcoming events and the three latest past ones as short cards, every past event as one line under its year, folded; each event has a page of its own at `/renginiai/<address part>/`, in English at `/en/events/<address part>/` when it has an English title), page texts (hubs, institutional sections and legal pages; a page without CMS text keeps its gap marker), images and PDF documents placed inside text.

- Images and documents are downloaded at build time and published as plain files under `/cms-media/` and `/cms-docs/`; visitors never reach the CMS.
- A page marked "not applicable" shows the standard sentence required for Resolution 480 sections.
- English shows only content that has an English version (D10).
- "Upcoming" is decided at build time, so the site must be rebuilt at least once a night (builder service, deployment phase).
- Screenshots with test content: `docs/design/cms/`.
- A build fed from the CMS has a different page count from the sample build; the e2e page-count check applies to the sample build that CI uses.

## Setting it up (operations)

The whole stack, including the sign-in gate and the builder, is described in `docs/deployment.md`; the steps below are what that setup does for the CMS.

1. **Database.** Create a database user for the CMS that owns the `cms` schema. Run migrations: `pnpm --filter @weblka/cms payload migrate`.
2. **Settings.** Copy `apps/cms/.env.example` and fill it in. `PAYLOAD_SECRET` needs at least 32 random characters.
3. **Run.** `docker build -f apps/cms/Dockerfile -t weblka-cms .`, with a volume mounted at `/data` for uploads.
4. **First user.** The first person to open `/admin` creates the first administrator. Do this **immediately** after the first start, before anyone else can reach the address.
5. **Build account.** As administrator, create a user with the role "Svetainės generatorius", enable its API key, and give the key to the build environment as `CMS_API_KEY`.
6. **Access.** Reachable only from the internal network or VPN, behind a sign-in proxy that enforces **MFA** (Payload has none built in). Open item O10.
7. **Backups.** The database and the `/data` volume, together.

Changing a collection's fields needs a new migration: `pnpm --filter @weblka/cms payload migrate:create <name>`, then commit it. After any change to the config run `pnpm --filter @weblka/cms generate`.

## Development

```bash
export PAYLOAD_SECRET=... CMS_DATABASE_URL=postgres://...   # a local throwaway database
pnpm --filter @weblka/cms dev                                # http://localhost:3100/admin
CMS_TEST_DATABASE_URL=postgres://... pnpm --filter @weblka/cms test
```

## The text editor and pasting from Word

Every rich text field uses the editor set up in `apps/cms/src/editor/index.ts`: Payload's defaults plus a toolbar that stays in view, tables, and a paste handler for Microsoft Word (`wordHtml.ts`, tested in `tests/wordHtml.test.ts` against a sample of Word's clipboard format).

What is kept from a Word paste, in the editor and on the website: headings, bold, italic, underline, strikethrough, subscript and superscript, left/centre/right/justified alignment, indents, bulleted and numbered lists with their levels, tables with merged cells (a bold first row becomes the header row), links and line breaks.

What is not kept, on purpose: **fonts, font sizes and colours**. The website's typeface and colours come from the brand book, the text sits on a dark background where Word's black text would be unreadable, and the security policy allows no inline styles. Pictures inside a Word document are not pasted either: upload them as images.

### Brand colours

The toolbar's "A" menu offers five choices and nothing else: gold, silver or olive text, a gold highlighter (ink text on gold) and a purple highlighter (white text on purple). They are the style book's colours in the combinations that pass contrast on the website's dark background; purple or ink text is deliberately missing. The list is `brandColours` in `apps/cms/src/editor/index.ts` (Payload's text state feature, marked experimental by its authors).

The editor stores only the name on the piece of text (`"$": {"color": "gold"}`), no styles. `apps/web/src/lib/richtext.ts` turns a known name into a class (`tc-gold`, `tc-mark-gold`, …; highlights are `<mark>`) and ignores any other name; the colours themselves are in `apps/web/src/styles/k1/pages.css`. To add a colour, change all three places and check its contrast. Colours pasted from Word are still dropped: an editor picks a brand colour by hand.

Word sends lists as ordinary paragraphs with typed bullets; the paste handler rebuilds real lists from them. Word Online and other programs already send real lists and are left to the editor.

The website shows only what `apps/web/src/lib/richtext.ts` allows; alignment and indents become class names styled in `styles/k1/pages.css`.

## Not done yet

- Installing on an LKA server (`docs/deployment.md`); one sign-in instead of two if LKA has an identity provider (O10).
- Reminders to review institutional pages every 3 months (the "last reviewed" date field exists).
- Password-reset email (no mail server configured: an administrator resets passwords).

## Known rough edges

- An author sees the button "Paskelbti pakeitimus" on a published item. Pressing it is refused by the server ("Jums neleidžiama atlikti šio veiksmo."), as intended, but the button should not be there.
- Payload's own Lithuanian translation says "Projektas" for a draft and "Lokalė" for language. These can be overridden.
- Profile pictures are the built-in ones. The default would ask gravatar.com, a third party, with a hash of each editor's address.

Screenshots with labelled test content: `docs/design/cms/admin/`.
