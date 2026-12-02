# CLAUDE.md — weblka (new lka.lt)

New public website for Generolo Jono Žemaičio Lietuvos karo akademija (LKA), replacing https://www.lka.lt/.

## Current phase
**Discovery done → awaiting stack and sitemap approval.** No production code exists yet.
Read first: `docs/discovery.md` (facts, owner decisions, open items) and `docs/decisions.md` (decision log).

## Ground rules
- **The repository is public.** Never commit secrets, server hostnames/IPs, internal URLs, admin paths, personal data, or the style book PDF.
- **Brand authority:** style book SVP-602D (summarised in `docs/discovery.md` §2). Font: Arial, self-hosted as Arimo. Colours: purple `#760038`, gold `#FDB913`, silver `#C0C0C0`, ink `#231F20`, olive `#889152`. Never use purple on dark or gold on white for text or essential UI.
- **Never invent facts** (admission requirements, dates, numbers, names). Mark copy we write as `DRAFT` for owner review.
- Lithuanian is the default at `/`; English lives under `/en/` (a curated subset).
- Nothing third-party loads before consent. Self-host fonts, assets and analytics.
- Strip EXIF/GPS from every image.
- Ask the owner about brand, content, legal, hosting and anything irreversible; decide implementation details yourself and record them in `docs/decisions.md`.

## Workflow
- Develop on the assigned feature branch; one PR per phase (foundations → components → templates → migration → hardening → launch).
- Design choices: build 2–3 coded options, take Playwright screenshots at phone, tablet and desktop widths, commit them to `docs/design/`, recommend one, and wait for the owner.

## Commands
_None yet: to be added with the foundations phase._
