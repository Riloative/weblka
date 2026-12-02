# CLAUDE.md — weblka (new lka.lt)

New public website for Generolo Jono Žemaičio Lietuvos karo akademija (LKA), replacing https://www.lka.lt/.

## Current phase
**Stack (D13) and sitemap (D14) approved. Direction E „Kinetika“ chosen (D17). The owner wants whole-site style options (D18): K1 „Kino“, K2 „Tipografija“ and K3 „Kontrastas“ (round 4, four pages each, `prototypes/kinetika/`) await the owner's choice.** See `docs/design/README.md`. Prototypes (not production code) are in `prototypes/`.
Also read `docs/stack-proposal.md` and `docs/sitemap.md`.
Read first:
- `docs/discovery.md`: facts, owner decisions, open items
- `docs/decisions.md`: decision log
- `docs/compliance-480.md`: the legal checklist for public-sector sites (Resolution 480)
- `brand/reference/`: screenshots of the current site

## Ground rules
- **The repository is public, by owner decision D15.** Never commit secrets, server hostnames/IPs, internal URLs, admin paths, personal data, or the style book PDF.
- **Brand authority:** style book SVP-602D (summarised in `docs/discovery.md` §2). Font: Arial, self-hosted as Arimo. Colours: purple `#760038`, gold `#FDB913`, silver `#C0C0C0`, ink `#231F20`, olive `#889152`. Never use purple on dark or gold on white for text or essential UI.
- **Never invent facts** (admission requirements, dates, numbers, names). Mark copy we write as `DRAFT` for owner review.
- Resolution 480 section names (`docs/compliance-480.md`) are fixed by law: never rename them.
- Lithuanian is the default at `/`; English lives under `/en/` (a curated subset).
- Nothing third-party loads before consent. Self-host fonts, assets and analytics.
- Strip EXIF/GPS from every image. Owner-supplied photos of identifiable people stay out of Git (gitignored `_photos/`, `k1-kino-foto/`, `docs/design/_private/`) until the owner approves publishing them.
- Ask the owner about brand, content, legal, hosting and anything irreversible; decide implementation details yourself and record them in `docs/decisions.md`.

## Workflow
- Develop on the assigned feature branch; one PR per phase (foundations → components → templates → migration → hardening → launch).
- The owner loves the pinned admission section (the page holds while the 4 steps are scrolled). Keep it, built in CSS (scroll-driven + sticky), with a reduced-motion fallback.
- Design choices: the owner wants a clearly **modern** look, not an evolution of the current site (round 1 was rejected as "boring"). Build 2–3 coded options, take Playwright screenshots at phone, tablet and desktop widths, commit them to `docs/design/`, recommend one, and wait for the owner.

## Commands
- View prototypes: `python3 -m http.server 8765 -d prototypes`, then open `http://127.0.0.1:8765/`. Fonts don't load over `file://`.
- Rebuild the Kinetika style prototypes after editing content: `python3 prototypes/kinetika/build.py`.
- Production commands will be added in the foundations phase.
