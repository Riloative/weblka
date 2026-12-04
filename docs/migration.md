# Content migration

Moving the content of the current lka.lt into the new site's CMS. **Status: not started.** Two possible sources:

1. **The old CMS's database export** plus its `uploads/` folder (open item O6, from LKA IT). Preferred: complete, structured, includes pages nothing links to.
2. **A crawl of the public site**, described here. It gets what a visitor can see.

## Crawling the public site

The site's protection refuses automated readers from outside, so the crawl is run from a computer the site answers normally (the staging server). The tool does **not** try to get around a bot challenge: if it meets one it stops, and the right fix is to ask whoever manages the protection to allow that computer's address.

```bash
python3 tools/crawl-old-site.py            # pages; result in ~/lka-crawl
python3 tools/crawl-old-site.py --files    # afterwards: documents and images too
```

- One request a second, one at a time, `robots.txt` obeyed, an honest name in each request. A few thousand pages take about an hour per 3,600.
- At the end it says how many addresses it skipped and why. If `robots.txt` keeps it out, the site's owner may decide to run it with `--ignore-robots`; that file is a request to crawlers, not an access control.
- Can be stopped with Ctrl+C and run again; it carries on.
- Needs only Python 3; nothing is installed.

What it writes (in `~/lka-crawl`, readable by its owner only):

| File | Contents |
|---|---|
| `pages.jsonl` | one line per address visited: status, title, redirect target, links found |
| `pages/` | each page exactly as received |
| `files.jsonl` | every document and image the pages refer to, and where it was found |
| `files/`, `files-done.jsonl` | the downloaded files (only with `--files`) |

**The result holds whatever the public site holds, including names, contacts and photos of people.** It must never be committed to this (public) repository. Delete it when migration is done.

## What happens with the content afterwards

Owner's instruction (2026-12-04): the new site is the final product. Old content is **adapted** to it, not copied across: structure, headings, order, length and presentation may change to fit the new design and good practice. Facts may not change.

- Each old page is mapped to its place in the new sitemap (`docs/sitemap.md`); the old site is not mirrored.
- Content is imported into the CMS **as drafts**. Someone at LKA approves each piece before it is published.
- Staff details and photos of identifiable people wait for the non-publication list (O17) and photo approvals (O8).
- Facts on key pages (admissions) are confirmed by the people who own them (O9).
- The old addresses in `pages.jsonl` become the redirect list (`docs/redirects.md`).

The import step itself is not built yet; it depends on what the old pages look like.
