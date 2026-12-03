# Redirects

Two kinds, both permanent (HTTP 301), both done by the public web server.

## 1. Old addresses of lka.lt

People have bookmarks, other sites link to lka.lt, and search engines know the old addresses. Each old address that still matters should lead straight to the matching new page.

- **The list** is `deploy/redirects.tsv`: one line per old address, then a tab, then the new address.
- `pnpm redirects` checks the list and writes `deploy/caddy/redirects.caddy`, the table the web server reads. Commit both files.
- `pnpm redirects --built` (after `pnpm build`) also checks that every new address exists in the built site. News stories and CMS files exist only in a build that reads the CMS, so run it where `CMS_URL` and `CMS_API_KEY` are set.
- On the server the table is read at start: after `git pull`, `docker compose restart web`.

**The list is empty today.** The old addresses must come from the old site's export (open item O6). The live site refuses automated readers (HTTP 403), so the addresses cannot be collected from here, and none were guessed.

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
