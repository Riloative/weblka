# Forms API (`apps/forms`)

The only part of the public site that accepts input. It receives the **registration for selection** form, the
**newsletter** subscription, the **contact form** and the **service rating**. Everything else on the site is static files.

## What it does with a submission

Checks run in this order; the first failure ends the request:

1. **Origin**: the `Origin` header must be the site's own origin, and `Sec-Fetch-Site` must not be cross-site.
2. **Content type and size**: JSON only, 16 KB at most (4 KB for the newsletter).
3. **Rate limit**: 5 posts per form per client address in 10 minutes. Addresses are held in memory only, never stored or logged.
4. **Honeypot**: a field people cannot see. If it is filled, the post is answered normally and dropped.
5. **Proof of work (ALTCHA)**: the browser solves a small puzzle in the background. No third party and nothing for the visitor to click (replaces reCAPTCHA, D8). The solution must be valid, unexpired, at least 3 seconds old, and not used before.
6. **Validation**: every field is checked on the server. Unknown fields are refused.

Then:

- **Registration** is encrypted and stored with a deletion date. A notice may be emailed to the admissions team; it says only that a registration arrived and contains **no personal data**.
- **Newsletter** stores a *pending* request and emails a confirmation link (double opt-in). Nothing is subscribed until the person presses the button on the confirmation page. Unconfirmed requests are deleted after 7 days. Without SMTP settings the form answers "unavailable" and stores nothing.

- **Contact form** (contacts page; also the feedback channel named in the accessibility statement): the name, address and message are encrypted with a **separate key pair**, held by the people who answer messages, and stored with a deletion date. The topic is kept readable so messages can be counted. A notice may be emailed; it names the topic only. **The form is switched off** (answers "unavailable", stores nothing) until `FORMS_CONTACT_PUBLIC_KEY` and `FORMS_CONTACT_RETENTION_DAYS` are set. It is for general questions; it is not a channel for formal requests or complaints that need a signature.
- **Service rating** (services page; Resolution 480, p. 23): one press, "useful" or "not useful". The database keeps a **count per service per day** and nothing else: no row per vote, no text, no address. One person can vote more than once; the rate limit and proof of work only make mass voting expensive. Only services listed in `FORMS_RATING_SERVICES` can be rated.

Logs contain event names only (`accepted`, `rejected` with the reason): no names, addresses or field values.

## How registrations are protected

- **The server cannot read what it stores.** Registrations are encrypted with a **public key**. The matching **private key** is held by the people who process registrations and never goes on the web server. If the public-facing service is compromised, registrations already collected stay unreadable.
- **The database role cannot read either.** The API's role (`forms_api`) has no rights on any table. It can only call four functions: add a registration, add a newsletter request, confirm one, purge expired rows.
- **Retention is enforced.** Every row has a deletion date; expired rows are deleted hourly. The retention period has **no default**: the service refuses to start until `FORMS_REGISTRATION_RETENTION_DAYS` is set, because that is a decision for the data controller (open item O3).

### Reading registrations (admissions staff)

On an internal computer that holds the private key file:

```bash
FORMS_READER_DATABASE_URL=... pnpm --filter @weblka/forms export-registrations path/to/private-key.json > registrations.csv
```

This uses the read-only `forms_reader` role. The CSV is personal data. Cells that start with `+`, `-`, `=` or `@`
(phone numbers, for example) get a leading apostrophe so a spreadsheet does not run them as formulas.

### Reading contact messages and ratings

```bash
FORMS_READER_DATABASE_URL=... pnpm --filter @weblka/forms export-messages path/to/contact-private-key.json > messages.csv
FORMS_READER_DATABASE_URL=... pnpm --filter @weblka/forms rating-report > ratings.csv
```

The messages file is personal data. The ratings report is counts by service and month.

## Setting it up (operations)

1. **Keys.** On the key holder's computer: `pnpm --filter @weblka/forms keygen`. Give the public key to operations. Store the private key in the password manager and keep an offline copy: **if it is lost, stored registrations cannot be recovered.**
2. **Database.** As the database owner, run `apps/forms/sql/001_init.sql` (safe to run again). Then enable login for the roles and set their passwords outside Git.
3. **Settings.** Copy `apps/forms/.env.example` and fill it in. `FORMS_ALTCHA_HMAC_KEY` needs at least 32 random characters.
4. **Run.** Build the image with `docker build -f apps/forms/Dockerfile -t weblka-forms .` and run it on the internal network. The web server proxies `/api/forms/*` to it and must append the client address to `X-Forwarded-For` (`FORMS_TRUST_PROXY=1`). Do not proxy `/api/forms/health` to the outside.

The service runs as a **single instance**: rate limits and used-solution tracking are in memory.

## Development

```bash
pnpm --filter @weblka/forms test                 # unit tests
FORMS_TEST_DATABASE_URL=postgres://... pnpm --filter @weblka/forms test   # plus database tests (CI does this)
pnpm --filter @weblka/forms dev                  # needs the settings above in the environment
```

The website's side is `apps/web/src/scripts/forms.ts`; its browser tests (`tests/e2e/forms.spec.ts`) answer the API themselves.

## Before this goes live (owner and LKA)

| Needed | From | Open item |
|---|---|---|
| Retention period for registrations; who processes them; whether a DPIA exists | Admissions + DPO | O3 |
| Privacy notice text for both forms | DPO | O3 |
| Who holds the registrations private key | Admissions | new: O20 |
| SMTP server and sender address for confirmation and notice emails | LKA IT | O10 |
| Which tool sends the newsletter and how confirmed subscribers reach it | Owner / IT | O5 |
| Contact form: who answers messages and holds its private key; retention period; where notices go | Owner + DPO | new: O21 |
| Which services are rated separately, and who looks at the results | LKA | O19 |
| Review of the email and form message texts (marked DRAFT) | Owner | — |

After updating the code, run `apps/forms/sql/001_init.sql` again as the database owner: it adds the contact and rating tables and is safe to repeat.
