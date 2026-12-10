#!/usr/bin/env python3
"""Copies the public pages of the old website into a folder, for content migration (docs/migration.md).

Run it from a computer the old site answers normally, for example the staging server:

    python3 tools/crawl-old-site.py                 # pages only, into ~/lka-crawl
    python3 tools/crawl-old-site.py --files         # afterwards: also download documents and images

It is deliberately slow and plain: one request a second, one at a time, an honest name, robots.txt obeyed.
It can be stopped (Ctrl+C) and started again; it carries on where it left off.
If the site answers with a bot challenge it stops and says so. It does not try to get around one:
ask whoever runs the site's protection to allow this computer's address instead.

The result contains whatever the public site contains, including people's names and photos.
Keep it out of Git and delete it when migration is done.

Needs only Python 3.9 or newer; nothing to install.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET
import zlib
from collections import Counter, deque
from html.parser import HTMLParser
from pathlib import Path

AGENT = "weblka-migration/1.0 (content migration for the site owner)"
PAGE_TYPES = ("text/html", "application/xhtml+xml")
# Linked things that are files, not pages. They are listed, and downloaded only with --files.
FILE_ENDINGS = (
    ".pdf .doc .docx .xls .xlsx .ppt .pptx .odt .ods .odp .rtf .txt .csv .zip .rar .7z "
    ".jpg .jpeg .png .gif .webp .svg .bmp .tif .tiff .ico .mp3 .mp4 .webm .mov .avi .wmv .ics"
).split()
SKIP_ENDINGS = (".css", ".js", ".map", ".woff", ".woff2", ".ttf", ".eot", ".xml", ".json", ".rss", ".atom")
# Never worth following: sign-in and admin screens, and print or share variants of the same page.
SKIP_PATH = re.compile(r"/(admin|login|logout|wp-admin|user|cart)(/|$)|[?&](print|showtemplate|share)=", re.I)


class Links(HTMLParser):
    """Collects what a page links to and its title. Nothing in the page is executed."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.pages: list[str] = []
        self.files: list[str] = []
        self.title = ""
        self._in_title = False
        self.base: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = dict(attrs)
        if tag == "base" and a.get("href"):
            self.base = a["href"]
        elif tag == "title":
            self._in_title = True
        elif tag in ("a", "area") and a.get("href"):
            self.pages.append(a["href"] or "")
        elif tag in ("img", "source", "video", "audio", "embed") and a.get("src"):
            self.files.append(a["src"] or "")
        elif tag == "object" and a.get("data"):
            self.files.append(a["data"] or "")
        elif tag in ("iframe", "frame") and a.get("src"):
            self.pages.append(a["src"] or "")
        if tag in ("img", "source") and a.get("srcset"):
            for part in (a["srcset"] or "").split(","):
                first = part.strip().split(" ")[0]
                if first:
                    self.files.append(first)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data


class Challenge(Exception):
    """The site answered with a bot challenge instead of the page."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Redirects are recorded, not followed blindly: the old address and where it leads are both wanted."""

    def redirect_request(self, *_args, **_kwargs):  # type: ignore[no-untyped-def]
        return None


OPENER = urllib.request.build_opener(NoRedirect)


def fetch(url: str, timeout: int, limit: int) -> tuple[int, dict[str, str], bytes]:
    """One request. Returns status, headers (lower-case names) and at most `limit` bytes of body."""
    req = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept-Encoding": "gzip", "Accept": "*/*"})
    try:
        with OPENER.open(req, timeout=timeout) as res:
            status, headers, body = res.status, {k.lower(): v for k, v in res.headers.items()}, res.read(limit + 1)
    except urllib.error.HTTPError as e:
        status, headers = e.code, {k.lower(): v for k, v in e.headers.items()}
        body = e.read(200_000)
    if headers.get("content-encoding", "").lower() == "gzip":
        try:
            body = gzip.decompress(body)
        except (OSError, EOFError, zlib.error):
            pass
    challenged = headers.get("cf-mitigated", "").lower() == "challenge" or (
        status in (403, 429, 503) and re.search(rb"Just a moment|challenge-platform|cf-chl|Attention Required", body)
    )
    if challenged:
        raise Challenge()
    return status, headers, body


def normal(url: str, base: str) -> str | None:
    """An absolute http(s) address without its #fragment, or None for things that are not addresses."""
    url = url.strip()
    if not url or url.startswith(("#", "mailto:", "tel:", "javascript:", "data:", "sms:", "callto:")):
        return None
    try:
        u = urllib.parse.urlsplit(urllib.parse.urljoin(base, url))
    except ValueError:
        return None
    if u.scheme not in ("http", "https") or not u.hostname:
        return None
    path = urllib.parse.quote(urllib.parse.unquote(u.path or "/"), safe="/%:@!$&'()*+,;=~-._")
    return urllib.parse.urlunsplit((u.scheme, u.netloc.lower(), path, u.query, ""))


def ending(url: str) -> str:
    path = urllib.parse.urlsplit(url).path.lower()
    return path[path.rfind(".") :] if "." in path.rsplit("/", 1)[-1] else ""


def decode(body: bytes, content_type: str) -> str:
    m = re.search(r"charset=([\w-]+)", content_type, re.I) or re.search(rb"<meta[^>]+charset=[\"']?([\w-]+)", body[:4000], re.I)
    name = m.group(1) if m else "utf-8"
    if isinstance(name, bytes):
        name = name.decode("ascii", "replace")
    try:
        return body.decode(name, "replace")
    except LookupError:
        return body.decode("utf-8", "replace")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--start", default="https://www.lka.lt/", help="where to begin (default: %(default)s)")
    ap.add_argument("--out", default=str(Path.home() / "lka-crawl"), help="folder for the result (default: %(default)s)")
    ap.add_argument("--delay", type=float, default=1.0, help="seconds between requests (default: %(default)s)")
    ap.add_argument("--max-pages", type=int, default=20000, help="stop after this many pages (default: %(default)s)")
    ap.add_argument("--files", action="store_true", help="download the documents and images the pages link to")
    ap.add_argument(
        "--files-list",
        metavar="FILE",
        help="download only the addresses in this file, one per line (as written by extract-old-site.py); implies --files",
    )
    ap.add_argument("--max-file-mb", type=int, default=100, help="skip files larger than this (default: %(default)s)")
    ap.add_argument(
        "--ignore-robots",
        action="store_true",
        help="visit addresses that robots.txt asks crawlers to stay away from (only for the site's own owner)",
    )
    ap.add_argument("--timeout", type=int, default=30)
    args = ap.parse_args()
    if args.delay < 0.5:
        ap.error("--delay must be at least 0.5 seconds: this must not load the site")

    start = normal(args.start, args.start)
    if not start:
        ap.error("--start is not an address")
    host = urllib.parse.urlsplit(start).hostname or ""
    bare = host[4:] if host.startswith("www.") else host
    own = {bare, "www." + bare}
    inside = lambda u: (urllib.parse.urlsplit(u).hostname or "") in own  # noqa: E731

    out = Path(args.out).expanduser()
    (out / "pages").mkdir(parents=True, exist_ok=True)
    (out / "files").mkdir(exist_ok=True)
    out.chmod(0o700)
    index_path, files_path = out / "pages.jsonl", out / "files.jsonl"

    # What is already done, from an earlier run.
    done: set[str] = set()
    known_files: dict[str, dict] = {}

    class Queue:
        """Addresses still to visit, each held once."""

        def __init__(self) -> None:
            self.items: deque[str] = deque()
            self.seen: set[str] = set()

        def append(self, url: str) -> None:
            if url not in self.seen:
                self.seen.add(url)
                self.items.append(url)

        def extend(self, urls: list[str]) -> None:
            for u in urls:
                self.append(u)

        def popleft(self) -> str:
            return self.items.popleft()

        def __len__(self) -> int:
            return len(self.items)

    queue = Queue()
    if index_path.exists():
        for line in index_path.read_text("utf-8").splitlines():
            row = json.loads(line)
            done.add(row["url"])
            queue.extend(row.get("links", []))
            if row.get("redirect"):
                queue.append(row["redirect"])
    if files_path.exists():
        for line in files_path.read_text("utf-8").splitlines():
            row = json.loads(line)
            known_files[row["url"]] = row
    queue.seen.discard(start)
    queue.items.appendleft(start)
    queue.seen.add(start)
    print(f"Result folder: {out}   already saved: {len(done)} pages")

    last = 0.0

    def get(url: str, limit: int = 20_000_000) -> tuple[int, dict[str, str], bytes]:
        """A paced request with two retries on network trouble; three challenges in a row end the run."""
        nonlocal last
        for attempt in range(3):
            time.sleep(max(0.0, last + args.delay - time.monotonic()))
            last = time.monotonic()
            try:
                status, headers, body = fetch(url, args.timeout, limit)
            except Challenge:
                raise
            except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
                if attempt == 2:
                    return 0, {"error": str(e)[:200]}, b""
                time.sleep(5 * (attempt + 1))
                continue
            if status == 429 or status >= 500:
                wait = min(int(headers.get("retry-after", "0") or 0) if headers.get("retry-after", "").isdigit() else 0, 300)
                time.sleep(max(wait, 15 * (attempt + 1)))
                if attempt < 2:
                    continue
            return status, headers, body
        return 0, {}, b""

    try:
        # robots.txt is obeyed, and may name a sitemap.
        robots = urllib.robotparser.RobotFileParser()
        root = "{0.scheme}://{0.netloc}".format(urllib.parse.urlsplit(start))
        status, _h, body = get(f"{root}/robots.txt", 500_000)
        robots.parse(body.decode("utf-8", "replace").splitlines() if status == 200 else [])
        allowed = (lambda _u: True) if args.ignore_robots else (lambda u: robots.can_fetch(AGENT, u))
        skipped: Counter[str] = Counter()
        sitemaps = list(robots.site_maps() or []) or [f"{root}/sitemap.xml"]
        seen_maps: set[str] = set()
        read_maps = 0
        while sitemaps and len(seen_maps) < 50:
            sm = sitemaps.pop()
            if sm in seen_maps or not inside(sm):
                continue
            seen_maps.add(sm)
            status, _h, body = get(sm)
            if status != 200:
                continue
            read_maps += 1
            try:
                for el in ET.fromstring(body).iter():
                    if el.tag.endswith("}loc") or el.tag == "loc":
                        loc = normal(el.text or "", sm)
                        if loc and ending(loc) == ".xml":
                            sitemaps.append(loc)
                        elif loc:
                            queue.append(loc)
            except ET.ParseError:
                pass
        if read_maps:
            print(f"Sitemaps read: {read_maps}; addresses queued: {len(queue)}")

        variants: Counter[str] = Counter()
        saved = 0
        with index_path.open("a", encoding="utf-8") as index, files_path.open("a", encoding="utf-8") as files_log:

            def note_file(url: str, found_on: str) -> None:
                if url not in known_files:
                    known_files[url] = {"url": url, "found_on": found_on}
                    files_log.write(json.dumps(known_files[url], ensure_ascii=False) + "\n")

            while queue and len(done) < args.max_pages:
                url = queue.popleft()
                if url in done:
                    continue
                if not inside(url) or SKIP_PATH.search(url):
                    skipped["another site, or a sign-in or print address"] += 1
                    continue
                end = ending(url)
                if end in FILE_ENDINGS:
                    note_file(url, "")
                    continue
                if end in SKIP_ENDINGS:
                    continue
                if not allowed(url):
                    skipped["robots.txt asks crawlers not to visit"] += 1
                    continue
                # A calendar or filter can produce endless addresses for one page: follow at most 60 per path.
                path = urllib.parse.urlsplit(url).path
                if urllib.parse.urlsplit(url).query:
                    variants[path] += 1
                    if variants[path] > 60:
                        skipped["more than 60 variants of one page"] += 1
                        continue
                done.add(url)
                status, headers, body = get(url)
                ctype = headers.get("content-type", "")
                row: dict = {"url": url, "status": status, "type": ctype.split(";")[0].strip(), "at": int(time.time())}
                if headers.get("error"):
                    row["error"] = headers["error"]
                if 300 <= status < 400 and headers.get("location"):
                    target = normal(headers["location"], url)
                    if target:
                        row["redirect"] = target
                        queue.append(target)
                elif status == 200 and row["type"] in PAGE_TYPES:
                    name = hashlib.sha1(url.encode()).hexdigest()[:16] + ".html"
                    (out / "pages" / name).write_bytes(body)
                    parser = Links()
                    try:
                        parser.feed(decode(body, ctype))
                    except Exception:  # a broken page must not end the run
                        pass
                    base = normal(parser.base, url) if parser.base else url
                    links = sorted({n for n in (normal(h, base or url) for h in parser.pages) if n and inside(n)})
                    for f in {n for n in (normal(h, base or url) for h in parser.files) if n and inside(n)}:
                        note_file(f, url)
                    for link in links:
                        if ending(link) in FILE_ENDINGS:
                            note_file(link, url)
                    row.update(file=name, title=" ".join(parser.title.split())[:300], bytes=len(body), links=links)
                    queue.extend(links)
                    saved += 1
                elif status == 200:
                    note_file(url, "")
                index.write(json.dumps(row, ensure_ascii=False) + "\n")
                index.flush()
                files_log.flush()
                if len(done) % 25 == 0:
                    waiting = sum(1 for u in queue.items if u not in done)
                    print(f"  {len(done)} addresses visited, at most {waiting} waiting, {len(known_files)} files listed", flush=True)

        print(f"Pages: {len(done)} addresses visited, {saved} new pages saved this run. Files listed: {len(known_files)}.")
        for why, n in skipped.most_common():
            print(f"  skipped: {n} addresses ({why})")
        if skipped["robots.txt asks crawlers not to visit"] and not args.ignore_robots:
            print(
                "  The site's robots.txt keeps this tool out of those addresses. It is a request to crawlers, not a lock.\n"
                "  If you are entitled to copy this site, run again with --ignore-robots. To see the rules:\n"
                f"    curl -s -A '{AGENT}' {root}/robots.txt"
            )
        if queue and len(done) >= args.max_pages:
            print("Stopped at --max-pages; run again with a higher number to continue.")

        if args.files_list:
            wanted = [u.strip() for u in Path(args.files_list).expanduser().read_text("utf-8").splitlines() if u.strip()]
            host = lambda u: urllib.parse.urlsplit(u).netloc.lower().removeprefix("www.")  # noqa: E731
            known_files = {u: {"url": u} for u in wanted if host(u) == host(start)}
            print(f"Files to fetch from {args.files_list}: {len(known_files)}")
        if args.files or args.files_list:
            (out / "files").mkdir(exist_ok=True)
            got = skipped = 0
            state = out / "files-done.jsonl"
            have = {json.loads(line)["url"] for line in state.read_text("utf-8").splitlines()} if state.exists() else set()
            cap = args.max_file_mb * 1_000_000
            with state.open("a", encoding="utf-8") as log:
                for n, url in enumerate(sorted(known_files), 1):
                    if url in have or not allowed(url):
                        continue
                    status, headers, body = get(url, cap)
                    row = {"url": url, "status": status, "type": headers.get("content-type", "").split(";")[0]}
                    if status == 200 and len(body) <= cap:
                        name = hashlib.sha1(url.encode()).hexdigest()[:16] + (ending(url) or ".bin")
                        (out / "files" / name).write_bytes(body)
                        row.update(file=name, bytes=len(body))
                        got += 1
                    else:
                        row["skipped"] = "too large" if len(body) > cap else "not available"
                        skipped += 1
                    log.write(json.dumps(row, ensure_ascii=False) + "\n")
                    log.flush()
                    if n % 25 == 0:
                        print(f"  files: {n} of {len(known_files)}", flush=True)
            print(f"Files: {got} downloaded, {skipped} skipped.")
    except Challenge:
        print(
            "\nThe site answered with a bot challenge instead of a page, so the crawl stopped.\n"
            "Nothing was done to get around it. Ask whoever manages the site's protection (Cloudflare)\n"
            "to allow this computer's public address, then run the same command again.",
            file=sys.stderr,
        )
        return 2
    except KeyboardInterrupt:
        print("\nStopped. Run the same command again to carry on.")
        return 130

    print(f"\nDone. To pack the pages for sending:\n  tar -C {out.parent} -czf lka-crawl-pages.tar.gz {out.name}/pages {out.name}/pages.jsonl {out.name}/files.jsonl")
    return 0


if __name__ == "__main__":
    sys.exit(main())
