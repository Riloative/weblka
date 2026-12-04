# Technology stack proposal

Status: **APPROVED by the owner on 2026-12-02 (D13).** Versions checked on 2026-12-02 against the npm registry, nodejs.org, postgresql.org, Docker Hub, and each project's own documentation or licence.

## Constraints this must satisfy (from discovery)
- **Hosting:**
  - runs on **LKA's own Linux VM with Docker** (D2)
  - no vendor cloud services
  - a public repository, so no infrastructure details in Git
- **Editing:** a non-technical team edits LT/EN news, events, galleries and pages, with **draft → review → publish** and scheduling (D4, D5).
- **Smallest possible attack surface:**
  - the public site is pre-rendered static files
  - the admin is isolated and behind MFA
  - the only public dynamic surface is a hardened forms endpoint (registration, newsletter, contact, service rating)
- **Resolution 480 features:**
  - site-wide search
  - RSS
  - information index
  - "last updated" dates
  - update reminders
  - service rating
  - easy-to-read and sign-language pages
- **Performance:** Lighthouse ≥ 95, CWV budgets, minimal JavaScript.

## Recommendation: Astro (static) + Payload CMS + a small forms API, all TypeScript

```
                    Internet
                        │  (Cloudflare or other WAF in front: IT to confirm, O10)
              ┌─────────▼──────────┐
              │ web  (Caddy 2.11)  │  serves /srv/site/current (read-only)
              │ security headers   │  proxies /api/forms/* → forms
              └───┬────────────────┘
                  │ internal network only
      ┌───────────▼──────────┐       ┌──────────────────────────────┐
      │ forms  (Node, Hono)  │──────▶│ PostgreSQL 18                │
      │ validation, ALTCHA,  │ insert│  schema forms  (insert-only  │
      │ rate limit, CSRF     │ only  │   role for the forms API)    │
      └──────────────────────┘       │  schema cms                  │
                                     │  schema analytics            │
 ── VPN / internal only ──────────── └──────────▲───────────────────┘
      ┌──────────────────────┐                  │
      │ MFA proxy (OIDC):    │      ┌───────────┴──────────┐
      │ LKA IdP if available,│─────▶│ cms (Payload 3)      │── publish/schedule ─┐
      │ else Authentik/      │      │ admin UI, media,     │                     │
      │ Keycloak             │      │ roles, versions      │      ┌──────────────▼───┐
      └──────────────────────┘      └──────────────────────┘      │ builder (Astro)  │
                                                                  │ astro build +    │
                                                                  │ pagefind → new   │
                                                                  │ release dir,     │
                                                                  │ atomic swap      │
                                                                  └──────────────────┘
```

### Components and current versions

| Layer | Choice | Version | Why |
|---|---|---|---|
| Runtime | Node.js LTS "Lithium" | 26.14 | Current LTS; required by the newest Payload and Directus |
| Package manager | pnpm workspaces | 12.25 | One monorepo: `apps/web`, `apps/cms`, `apps/forms`, `packages/*` |
| Language | TypeScript, `strict` | 7.0 | TS 7 is the new native compiler. If `astro check` or Payload tooling isn't compatible yet, pin the last 6.x and record it |
| Public site | **Astro**, `output: 'static'` | 7.4 | Zero JS by default; islands only where interaction is needed. Built-in i18n routing (LT at `/`, EN at `/en/`). Image pipeline. MIT |
| Styling | Plain CSS with cascade layers + **design tokens** as CSS custom properties, generated from one `tokens.json` | — | No framework runtime; tokens drive the documented, contrast-checked pairings |
| Font | **Arimo** (OFL), self-hosted, subset to Latin + Latin Extended-A | 5.3 (`@fontsource/arimo`) | Style book: Arial (D3) |
| i18n strings | JSON message files per locale + `Intl.PluralRules` / `Intl.DateTimeFormat` / `Intl.NumberFormat` | — | Lithuanian has three plural categories (one / few / other) and its own date formats; no runtime library needed |
| Search | **Pagefind** | 1.6 | Static index built at deploy time; LT + EN; works without a server (p. 30) |
| Images | Astro assets + **sharp** | 0.35 | AVIF/WebP responsive sets. Uploads re-encoded on ingest, which **strips EXIF/GPS**; a CI test asserts no metadata reaches the output |
| CMS | **Payload** + `@payloadcms/db-postgres` | 3.94 | See the comparison below |
| Database | **PostgreSQL** | 18.x | One instance, separate schemas and roles per service. 19.0 is days old; move to it after its first minor releases |
| Forms API | Node + **Hono**, schema validation, **ALTCHA** (self-hosted proof-of-work) | altcha 3.8 / altcha-lib 2.10 | The only public dynamic surface. Honeypot + minimum fill time + Origin/Fetch-Metadata checks + signed CSRF token + per-IP rate limits (D8) |
| Web server | **Caddy** | 2.11 | Small config, automatic TLS, simple header policy. Nginx is fine instead if IT prefers it (O10) |
| Analytics | **Umami**, self-hosted, cookieless | 3.x | MIT; uses the same Postgres; tracker served first-party; no consent banner needed for it (D9) |
| Newsletter | **listmonk**, self-hosted, *if* we replace today's tool | 6.x stable | AGPL; Postgres; double opt-in; three lists (applicants, readers, alumni). Final choice depends on O5 |
| Video | YouTube "facade": thumbnail + button; `youtube-nocookie.com` iframe only after a click | — | Nothing from Google loads before the visitor chooses |
| Unit tests | **Vitest** | 5.1 | i18n, date/plural formatting, form validation, slug/redirect logic |
| E2E + a11y | **Playwright** + **@axe-core/playwright** | 1.65 / 4.14 | Key journeys in LT and EN; axe on every template |
| Visual regression | Playwright `toHaveScreenshot` at 360/390/768/820/1024/1280/1440/1920 | — | Baselines committed |
| Performance | **Lighthouse CI** with budgets | 0.16 | Fails CI below 95 in any category or over the JS/CSS/image budgets |
| Lint/format | **ESLint** + typescript-eslint + **Prettier** | 10.16 / 3.10 | — |
| Security in CI | CodeQL, Dependabot, GitHub secret scanning + push protection (free on public repos), `gitleaks`, OSV-Scanner, Trivy image scan | — | All in GitHub Actions |
| Containers | Docker Compose on the VM; images built in CI | — | Deploy mechanism (push over SSH vs. the server pulling from a registry) depends on O10 |

### How publishing works
1. An editor writes a draft in LT, optionally with an EN version. The approver role reviews and **publishes now or schedules** it (Payload drafts, versions, `schedulePublish`).
2. Publishing queues a build job. The builder pulls published content from the CMS on the internal network, runs `astro build` and Pagefind into a **new release directory**, runs a smoke check, then **atomically switches** `current` to it. The previous five releases are kept for instant rollback.
3. A typical news-only change should take about 1–3 minutes to go live. Exact build time is measured once the real content is migrated (O6), and incremental builds are added if needed.

### Security posture summary
- **Public:** static files + one forms endpoint.
  - No CMS, database, admin or framework server is reachable from the internet.
- **Admin:** reachable only from the internal network or VPN.
  - An OIDC proxy enforces **MFA** (Payload has no built-in MFA, per its own docs).
  - Payload roles: `author`, `translator`, `approver`, `admissions` (can read registrations only), `admin`.
- **Registrations** (personal data, including minors):
  - stored in a separate schema written by an insert-only role
  - sensitive fields encrypted at the column level
  - automatic deletion after the retention period (O3)
  - readable only by the `admissions` role in the internal admin
  - **no personal data in notification emails**
- **Headers:**
  - strict CSP with no inline scripts (hashes) and `frame-ancestors 'none'`
  - HSTS
  - `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP
  - `security.txt`
- **Checklist:** OWASP ASVS 5.0, Level 2, tracked in the hardening phase.

## Alternatives considered

### CMS
| Option | Licence | Pros | Cons |
|---|---|---|---|
| **Payload 3** *(recommended)* | MIT | TypeScript end to end, same language as the site. Field-level LT/EN localisation, drafts, versions, autosave and **scheduled publish** built in (official docs). Fine-grained access control makes the approver workflow a configuration task. Postgres. | Admin is a Next.js app, so a heavier dependency tree (mitigated by being internal-only). No built-in MFA (we put MFA at the proxy anyway). Acquired by Figma in 2025: a roadmap risk, but MIT means it can be forked. |
| Strapi 5 Community | MIT (CE); `ee/` code is commercial | Large community; mature i18n. | **Review workflows are an Enterprise-plan feature** (official docs), and our D5 workflow needs them. History of security advisories. |
| Directus 12 | **MSCL-1.0** (source-available; internal use permitted; some features behind a licence key) | Excellent data-studio UI on Postgres; flows/automation. | Not open source. Licence terms could change again; procurement/legal review needed. |
| Drupal 11 (headless) | GPL | Very mature, strong workflows and i18n, widely used in government. | PHP + a second language and toolchain; a larger attack surface to patch; heavier to host. |
| Git-based (Decap, Keystatic) | MIT | No database. | Ruled out: the repo is public, so drafts would be public; editors would need GitHub accounts (D4). |

### Site framework
| Option | Verdict |
|---|---|
| **Astro** *(recommended)* | Static by default, first-class i18n routing, image pipeline, islands for small interactive parts. Your stated leaning. |
| Eleventy | Excellent static generator, but more hand-built plumbing for images, i18n and TypeScript. |
| Next.js static export | More client JavaScript by default; harder to hit Lighthouse ≥ 95 consistently. |

## What I need from you
1. **Approve or change** the stack above.
2. **IT input (O10)**, which is needed before the foundations PR deploys anywhere. I can build and test everything in CI without it:
   - Is there an LKA identity provider (the one behind `mano.lka.lt`) that can do OIDC with MFA for the CMS admin?
   - Does Cloudflare stay in front?
   - How may deployments reach the server?
