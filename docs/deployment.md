# Deployment

Status: **built and tested on a throwaway stack; not yet installed on an LKA server.** The server details are open item O10, so nothing here names a real host, address or path.

Everything runs with Docker Compose on one Linux server (D2). The files are in `deploy/`.

## What runs

| Service | What it does | Reachable from |
|---|---|---|
| `web` | Caddy. Serves the static site, passes `/api/forms/*` to `forms`. | The internet |
| `forms` | Forms API (`docs/forms.md`). | Only through `web` |
| `gate` | Caddy. The editors' entrance: every request must pass `auth` first. | Internal network or VPN only |
| `auth` | Authelia. Sign-in with a password **and** a second factor (authenticator app or security key). | Only through `gate` |
| `cms` | Payload CMS (`docs/cms.md`). | Only through `gate` |
| `builder` | Rebuilds the site when content is published, and every night. | Nothing outside; the CMS calls it |
| `db` | PostgreSQL 18. | `cms` and `forms` only |

How they are separated:

- **Networks.** `web` and `forms` share one network. `cms`, `auth`, `builder` and `db` sit on networks with no route to or from the internet. The public web server cannot even resolve the names of the CMS, the builder or the database (checked by the test below).
- **Database.** One role per service. The CMS role owns only its schema. The forms role can only call four functions and cannot read any table.
- **Containers.** No extra privileges, all capabilities dropped except the few a service needs, logs capped in size.
- **The site is files.** `builder` writes each build to a new folder and switches a link to it in one step. `web` has that volume read-only.

## Publishing, step by step

1. An approver publishes in the CMS. The CMS tells the builder (shared secret, internal network).
2. The builder waits 20 seconds for further edits, then builds the site from published CMS content.
3. It checks the result (home pages in both languages, error page, sitemap, search index, a minimum number of pages).
4. Only if the check passes does the new release go live. Otherwise the live site stays as it was and the reason is logged.
5. The five newest releases are kept. Measured on the test stack: a published story was live in about 30 seconds.

Also rebuilt every night at 00:05 Vilnius time, so events move from "upcoming" to "past" and scheduled content appears.

Operator commands:

```bash
docker compose exec builder node dist/cli.js list        # releases; the live one is marked
docker compose exec builder node dist/cli.js rollback    # back to the previous release
docker compose logs builder                              # why a build was not published
```

The builder refuses to publish the built-in sample content: with `BUILDER_REQUIRE_CMS=1` (the default) it builds nothing until `CMS_API_KEY` is set.

## Signing in to the CMS

Editors sign in twice: first at the gate (password + second factor), then in the CMS (its own password). The gate decides who may reach the CMS at all; the CMS decides what each person may do there.

- People are listed in a `users.yml` file on the server (template: `deploy/authelia/users.example.yml`). It is not in Git.
- Each person enrols their own authenticator app or security key at first sign-in. The enrolment asks for a one-time code that the service sends by email. **Until a mail server is configured, that code is written to a file on the server** and the administrator reads it out to the person. This is workable for a handful of editors, not more.
- Five wrong passwords in ten minutes lock an account for half an hour. Sessions end after one hour without activity.
- If LKA has an identity provider with MFA (O10), it should replace this service, so that editors have one sign-in and accounts are closed centrally when people leave.

Screenshots from the test run: `docs/design/deploy/`.

## Installing

On the server, in a checkout of this repository:

1. `cp deploy/.env.example deploy/.env` and fill it in. Generate each secret with `openssl rand -base64 48`. Keep the file readable by the deploy user only (`chmod 600`).
2. Create `deploy/authelia/users.yml` from the example. Make each password hash with `docker compose run --rm auth authelia crypto hash generate argon2`.
3. Registration key pair and retention period: see `docs/forms.md`. The forms service does not start without both.
4. `cd deploy && docker compose build && docker compose up -d`
5. Open the editors' entrance, sign in, enrol a second factor. The CMS then asks you to create the first administrator: **do this at once**.
6. In the CMS create a user with the role "Svetainės generatorius", enable its API key, put the key in `deploy/.env` as `CMS_API_KEY`, then `docker compose up -d builder`. The first real build starts by itself.
7. At launch set `SITE_ROBOTS=all`. Until then every page is sent with "noindex". The full order of steps is in `docs/launch-checklist.md`.
8. `SITE_ALIASES` lists other names of the site (the bare domain) that should send visitors to the main address (`docs/redirects.md`).

The database is prepared on first start by `deploy/db/init.sh`. CMS database changes are applied by the CMS itself when it starts.

Updating: `git pull`, `docker compose build`, `docker compose up -d`, then `./scripts/rebuild-site.sh` (the site itself is rebuilt only on request, on publish, or at night).

**If the first build never goes live** and the builder log ends with the search indexer killed by "SIGILL": the virtual machine's CPU type is too generic for the indexer's binary. Set the VM's CPU type to "host" (seen on Proxmox with `x86-64-v2-AES`), restart the VM, and check with `docker compose exec builder /repo/apps/web/node_modules/.bin/pagefind --version`.

## Certificates

- **Public site.** With a host name in `SITE_ADDRESS`, Caddy obtains and renews a certificate by itself. If a WAF or CDN stays in front (O10), this and the `trusted_proxies` note in `deploy/caddy/web.Caddyfile` need IT's input.
- **Editors' entrance.** It is not reachable from the internet, so it cannot get a public certificate by itself. Either IT supplies a certificate (`ADMIN_TLS`, `ADMIN_CERTS_DIR`), or Caddy issues one from its own authority, which editors' computers must then be set to trust.

## Backups

`deploy/scripts/backup.sh /path/to/folder` writes the database, CMS uploads and sign-in data, with checksums. Tested: the database dump lists and the archives open.

Not decided (O10): where backups are kept, how long, encryption and off-site copies, and a scheduled restore test. The backup contains personal data (newsletter addresses, encrypted registrations, editors' accounts).

Restore, in outline: start `db` alone on an empty volume, `pg_restore --clean --if-exists -U postgres -d weblka` from the dump, unpack the two archives into the `cms` and `auth` volumes, then start the rest.

## Logs

Container logs are capped at 50 MB per service. The web server's access log contains visitors' IP addresses, which are personal data: how long they are kept and whether they are forwarded anywhere is for IT and the data protection officer (O10).

## Testing the deployment

```bash
deploy/scripts/smoke.sh
```

Starts the whole stack with throwaway secrets and checks it from outside: pages and error page, security and cache headers, hidden files refused, forms API reachable but its health check hidden and foreign origins refused, CMS unreachable without sign-in, the public web server cut off from internal services, rebuild on request, rollback. CI runs it on every change.

Checked by hand once (not automated): password alone does not open the CMS; password plus authenticator code does; a story published in the CMS appeared on the public site.

## Not done yet

- **The redirect list is empty.** The mechanism is built and tested (`docs/redirects.md`); the old addresses come with the old site's export (O6).
- **Visitor statistics** are in the stack but switched off, with questions open for the data protection officer (`docs/analytics.md`).
- **Image delivery.** The server builds images from a checkout. Whether CI should publish images for the server to pull depends on O10.
- **Alerts.** The checks exist (`docs/monitoring.md`); where alerts go and a check from outside the server are for LKA IT.
- **`security.txt`** is published once `SECURITY_CONTACT` is set; LKA has not named a contact yet.

Security measures as a whole are described in `docs/security.md`.

## Needed from LKA IT (O10)

1. Server: OS, CPU/RAM/disk, whether it can reach the internet for updates and certificates.
2. Is there an identity provider with MFA that the CMS entrance can use (OIDC)?
3. How editors reach the internal entrance (VPN, office network) and which host name it gets.
4. Whether a WAF/CDN stays in front of the public site, and its address ranges.
5. Certificates for the internal entrance.
6. Mail server for sign-in codes, newsletter confirmations and notices.
7. Backup destination, retention, and who tests restores.
8. Log retention, and who watches alerts.
