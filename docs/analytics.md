# Visitor statistics

Owner decision D9: self-hosted, cookieless statistics on LKA's own server. The approved tool is **Umami** (`docs/stack-proposal.md`), version 3.5.1.

**Status: built and tested on a throwaway stack. Switched off** until the site's identifier is set (below). The text for visitors is a DRAFT and the data protection officer has not reviewed any of this.

## What is collected

One message per page view, sent by a small script of our own (`apps/web/src/lib/analytics.ts`, about 20 lines that decide everything that leaves the browser):

| Sent | Not sent |
|---|---|
| the page's path (`/stojantiesiems/`) | the query string (search words, tokens from emailed links) |
| the page title | |
| the name of the website the visitor came from (`https://www.google.com/`) | the page there, and its query |
| browser language, screen size | anything typed into a form |

The statistics service adds, from the request itself: browser, operating system, device type, and country, region and city worked out from the address.

- **No cookie, nothing stored in the browser.** Checked by a browser test.
- **The service never sees a visitor's full IP address.** The public web server cuts off the last part first (IPv4: last number; IPv6: everything after the first three groups) and removes cookies and other identifying headers. The service's tables have no address column. Both are checked by `deploy/scripts/smoke.sh`.
- **Do Not Track and Global Privacy Control are honoured:** the browser then sends nothing.
- Nothing goes to a third party. The service has no route to the internet; its "phone home" features are off as well.
- Umami's own tracker script is **not** used. It has grown to include error reporting and a session recorder; ours sends page views only.

Visitors are told apart for one month at most: the service makes a visitor number from the (shortened) address, browser type and a value that changes monthly. It cannot be turned back into an address.

## Open questions for LKA (before switching on)

1. **Data protection officer:** is this acceptable without consent? D9 assumed so because nothing is stored on the visitor's device; the DPO should confirm, and approve the DRAFT sentence on the cookies page (`cookies.stats`) and a matching paragraph for "Asmens duomenų apsauga".
2. **Location:** city-level location is stored. It is approximate (the address is shortened first) but the DPO may prefer country only. That needs a change; ask.
3. **Retention:** Umami keeps data until someone deletes it. How long should it be kept? Deleting old data is not automated yet.
4. **Who may see the statistics**, and who administers the accounts.

## Switching it on

1. Open the statistics pages: the editors' entrance host, port from `STATS_BIND` (default 8444). Sign in at the gate (password and second factor), then in Umami.
2. **Umami's first account is `admin` with a published default password. Change it at once.** Until then the gate is the only protection.
3. Add the website there; copy its identifier into `deploy/.env` as `ANALYTICS_WEBSITE_ID`; `docker compose up -d builder`; start a rebuild (publish anything, or wait for the nightly build).
4. Check a page view arrives. Check the cookies page now shows the statistics paragraph.

Switching off: empty `ANALYTICS_WEBSITE_ID`, rebuild. Pages then contain no statistics script at all.

## How it is put together

- `analytics` container: read-only, no extra privileges, on internal networks only. Database: schema `analytics` in the same PostgreSQL, owned by a role that can touch nothing else. It is included in `backup.sh`.
- Public side: `POST /api/stats` only, 4 KB at most, passed to the service's collect address. Every other address of the service answers 404 on the public site.
- Statistics pages: behind the same sign-in gate as the CMS, on their own port.
- The site's script is added only when the build has a well-formed identifier.

## Tests

- `apps/web/src/lib/analytics.test.ts`: what is sent.
- `apps/web/tests/e2e/analytics.spec.ts`: in a real browser, on a build with statistics on (CI builds one): one message, no query string, nothing stored, opt-out signals honoured.
- `deploy/scripts/smoke.sh`: a page view sent through the public web server is counted; nothing else of the service is public; address shortening; pages behind the gate.

## Known limits

- **No rate limit** on `/api/stats`: someone could send false page views. The numbers are a guide, not an audit.
- Signing in to the statistics pages after the gate was not tried end to end here (the gate itself was, for the CMS).
- People sign in twice (gate, then Umami), as with the CMS.
- Visitors behind one office or school network with the same browser can be counted as one.
