# Redirects

Two kinds, both permanent (HTTP 301), both done by the public web server.

## 1. Old addresses of lka.lt

People have bookmarks, other sites link to lka.lt, and search engines know the old addresses. Each old address that still matters should lead straight to the matching new page.

- **The list** is `deploy/redirects.tsv`: one line per old address, then a tab, then the new address.
- `pnpm redirects` checks the list and writes `deploy/caddy/redirects.caddy`, the table the web server reads. Commit both files.
- `pnpm redirects --built` (after `pnpm build`) also checks that every new address exists in the built site. News stories and CMS files exist only in a build that reads the CMS, so run it where `CMS_URL` and `CMS_API_KEY` are set.
- On the server the table is read at start: after `git pull`, `docker compose restart web`.

**The list has 257 old page addresses** (183 Lithuanian, 74 English), all seen in the 2026 crawl of the old site (`docs/migration.md`); none were guessed.

- An old page whose text was adapted leads to the new page that carries it (the `sources` of each file in `apps/web/src/content/pages/`). Where one old page fed two new ones, it leads to the one that took most of it.
- Old pages with no successor (closed study programmes, library resource lists, video pages, unit pages of the old structure tree, yearly news lists) lead to the closest section page.
- The old English pages had no `/en/` prefix; they lead to the new English pages.
- Two old addresses are the same as the new ones (`/korupcijos-prevencija/`, `/praneseju-apsauga/`) and need no redirect.

Not in the list yet:

- **News stories and events** are not in the list because a pattern in `deploy/caddy/web.Caddyfile` covers them: imported stories keep their address part, so `/2026-m/<story>/` and `/naujienos-2025-m/<story>/` lead to `/naujienos/<year>/<story>/`, and an imported event keeps its old address `/renginiai/<event>/`, which is now its own page. Only an old event address with no page on the new site is sent to the events list. A story that was not imported or is not published yet answers "page not found" after the redirect.
- **Photo galleries** (about 220 addresses): no decision yet on whether they are brought over.
- **The 20 old English news stories**: not imported.
- **Uploaded documents** (`/uploads/…`) are redirected **by folder** (2026-12-10): a line whose old address ends with `/*` sends any file directly in that folder (not in its sub-folders) to the new page that lists its documents, for example the yearly financial-report folders to `/administracine-informacija/`. Files are never listed one by one, because a file's own name can hold a person's name; for the same reason one folder whose name holds a person's name is left out. 74 folders are covered: every folder that held a document linked from the old Lithuanian pages, except the top `/uploads/Dokumentai/` folder (too general to stand for one page). Where a folder's files belonged to several new pages, it leads to the page they all sit under. The visitor lands on the page, not on the file: the document is found there once it is imported and listed.
- **Not covered:** pictures, documents linked only from news stories (22), the historical statutes and officers' portraits archives.
- **Old staff pages whose address contains a person's name** (about 50). A name is personal data and this repository is public, so they are left out on purpose and answer "page not found".
- Six old pages with no clear content or successor (`/gic/`, `/1x/` to `/4x/`, `/nuo-5-56-iki-155/` and its English twin) and the old English links page.
- Addresses that only the old server's access logs or Search Console would show (both need LKA IT).

What the check refuses, with the line number:

- an old address that is a page or folder of the new site (it would hide that page);
- a new address that is not in the route table, a news story, an event or a CMS file;
- a new address on another website;
- the same old address twice, and a redirect that leads to another redirect;
- an old address with a query string (`/index.php?page=…`). **Not supported yet.** If the export shows the old site used such addresses, this needs a small addition.

Behaviour:

- An old page address matches with and without its final slash. An old file address (`/uploads/x.pdf`) matches exactly.
- Matching is case-sensitive.
- The visitor's query string is dropped.
- An old address that is not in the list gets the normal "page not found" page, which has search and the site index.

### Filling the list (during content migration)

1. Take every page, news story and uploaded file from the export, with its old address.
2. Add the addresses that get visits or have links from other sites: from the old server's access logs and from Google Search Console (both need LKA IT).
3. Map each to its new page. Old pages with no successor go to the closest section page, not to the home page.
4. After launch, watch the web server's log for 404 answers for a few weeks and add what was missed.

## 2. Other names of the site

`SITE_ALIASES` in `deploy/.env` lists the other names (the bare domain, any old name), comma-separated. Each sends the visitor to `SITE_URL` with the same path and query. Each needs DNS pointing at the server and gets its own certificate.

## Tests

- `apps/web/src/lib/redirects.test.ts`: the rules above, and that the committed table matches the list.
- `deploy/scripts/smoke.sh`: a test old address answers 301 to the new page; another site name answers 301 to the main address.
