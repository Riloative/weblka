# Security

What protects the site, where each measure lives, and what is still open. Deployment details are in `docs/deployment.md`; forms in `docs/forms.md`; the CMS in `docs/cms.md`.

## The shape of it

- **The public site is files.** No application server, database or CMS is reachable from the internet. The one exception is the forms API, behind the web server.
- **The CMS is internal.** Reachable only from the internal network or VPN, behind a sign-in with a second factor.
- **Personal data is encrypted for its readers.** Registrations and contact messages are encrypted with public keys; the private keys never go on the server.
- **Nothing third-party loads.** Fonts, scripts, styles and search are served by the site itself.

## Content security policy

Set by the web server in `deploy/caddy/web.Caddyfile`:

| Rule | Meaning |
|---|---|
| `default-src 'none'` | Anything not listed below is refused. |
| `script-src 'self' 'wasm-unsafe-eval' 'sha256-…'` | Only the site's own script files. No inline scripts except one fixed line in the page head (allowed by its hash). `wasm-unsafe-eval` is needed by the search index and allows nothing else to be evaluated. |
| `style-src 'self'` | Only the site's own stylesheets. No inline styles at all. |
| `img-src 'self' data:` | Own images; `data:` for a small texture defined in the stylesheet. |
| `font-src`, `connect-src`, `media-src`, `manifest-src`, `worker-src 'self'` | Own origin only. Forms post to the same origin. |
| `frame-ancestors 'none'` | The site cannot be shown inside another site (clickjacking). |
| `form-action 'self'`, `base-uri 'self'`, `object-src 'none'` | Forms cannot be redirected elsewhere; no plug-ins. |

How it is kept true:

- The build never inlines scripts or styles (`astro.config.ts`), and components use no `style` attributes.
- `tests/e2e/csp.spec.ts` reads the policy from the Caddyfile, loads **every page** under it, uses the menu, search and a form, and fails on anything the browser blocks. It also checks that the hash matches the one inline line. Confirmed that it fails when the policy is deliberately broken.
- `deploy/scripts/smoke.sh` checks that the running web server sends the policy.

**The one outside address in the policy** is `frame-src https://www.youtube-nocookie.com` (owner, 2026-12-08): Videoteka plays a video in YouTube's privacy-enhanced player after the visitor clicks it (`apps/web/src/scripts/videos.ts`). Before the click the page holds only links and nothing from YouTube loads; `tests/e2e/csp.spec.ts` checks both halves. Scripts, styles, pictures and connections from outside stay forbidden.

**When something new is embedded** (video, a map, analytics): do not loosen the policy by hand. Self-host where possible; a third-party embed loads only after consent and needs its own `frame-src` entry, agreed with the owner first.

## Other response headers

| Header | Value | Where |
|---|---|---|
| `Strict-Transport-Security` | one year | public and internal |
| `X-Content-Type-Options` | `nosniff` | all |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (public), `same-origin` (internal), `no-referrer` (forms API) | |
| `Permissions-Policy` | camera, microphone, location, payment, USB all off | public |
| `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` | `same-origin` | public |
| `X-Robots-Tag` | `noindex` until launch; always on the internal entrance | |
| `Server` | removed | |

The forms API answers with `default-src 'none'`: its replies are data and nothing in them may ever run. The internal entrance forbids framing and plug-ins only, because the CMS admin panel manages its own scripts.

`includeSubDomains` and `preload` are **not** set on HSTS: they would bind every other lka.lt subdomain, which is a decision for LKA IT.

## security.txt

`/.well-known/security.txt` (RFC 9116) tells researchers where to report a problem. It is published only when `SECURITY_CONTACT` is set in `deploy/.env`; its expiry date moves forward with every nightly build. **No contact has been named yet**, so no file is published.

## Containers

- No extra privileges; all capabilities dropped except the few a service needs.
- Read-only root file system for the public web server, the internal entrance, the forms API and the CMS. The builder and the database write only to their own volumes.
- Internal services have no route to or from the internet.

## In CI

Secret scanning over the full history (gitleaks), dependency audit (fails on high or critical), CodeQL, Dependabot (weekly), the full test suites, and the deployment stack test.

## Known limits

- **Search results** are written into the page as HTML produced by the search index of our own pages. The policy would stop a script from running even if that content were tampered with.
- **Editors sign in twice** and the sign-in service keeps its own user list (see `docs/deployment.md`).
- **One person can rate a service more than once.** The rating is a signal, not a poll.
- **Rate limits are per server process** and reset on restart.
- **The statistics address (`/api/stats`) has no rate limit**; false page views can be sent (`docs/analytics.md`).
- **The public web server can now reach one internal service**, statistics, and passes it page-view messages only.

## Not done

- Alert delivery and a check from outside the server (`docs/monitoring.md`): the checks exist, nobody is alerted yet.
- A penetration test and an independent accessibility audit before launch.
- Web-server access-log retention (personal data) and backup retention: decisions for LKA IT and the data protection officer (O10).
- Container images are referenced by version tag, not pinned by digest.
- The list of redirects from old addresses is empty until the old site's export arrives (`docs/redirects.md`).

## Needed from LKA

1. A **security contact** (address or reporting page) for `security.txt`.
2. Whether HSTS may cover all subdomains.
3. Who receives security alerts and handles incidents, including the 72-hour personal-data breach notification.
