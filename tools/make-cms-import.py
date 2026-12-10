#!/usr/bin/env python3
"""Turn the old site's news stories and events into a file the CMS can load (docs/migration.md).

Reads   <crawl>/extracted/content.jsonl   (written by extract-old-site.py)
        deploy/redirects.tsv              (to point links between old pages at their new addresses)
Writes  one JSON file: {"news": [...], "events": [...], "documents": [...], "report": {...}}

Load it with tools/cms-import.mjs (on the server: deploy/scripts/import-content.sh). Everything arrives in the
CMS as a draft; nothing is published by the import.

What is brought over, and how:
  - Lithuanian stories and events. Videos are left out (they have their own list, "Vaizdo įrašai").
  - Pictures and PDF documents are named by their old address ("pictures", "files"); the loader finds the
    downloaded file for each address in the crawl folder (cms-import.mjs --files). A story's first picture
    becomes its main picture, the rest its gallery. Photo galleries of the old site are not included.
  - Documents linked from the old site's Lithuanian pages go to "documents", each with the address of the new
    page it belongs to and the heading it stood under. They arrive unlisted: someone who may publish ticks them.
    Left out: files that are not PDF, documents called "CV" (a named person's), pages without a new address.
  - The address part (slug) stays the same as on the old site, so old links can be redirected by a pattern.
  - The introduction is the opening sentences of the first paragraph (at most 400 characters); the text
    carries on from where the introduction stops, so nothing is said twice and nothing is lost.
  - Links to other pages of the old site point to the matching new page; where there is none, the words stay
    and the link is dropped. Links to other websites are kept.
  - Events on the old site carry a day but no time: they start at 00:00, which the website shows as a day only.
  - The category of every story is "academy": the old site has no categories. Editors change it when reviewing.

The output holds what the old site published, names included. It must never be committed to the repository.
Needs Python 3.9+ only.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

VILNIUS = ZoneInfo("Europe/Vilnius")
OLD_HOSTS = {"www.lka.lt", "lka.lt"}
LEAD_MAX = 400
GALLERY_MAX = 60  # the same limit as the CMS field
TITLE_MAX = 300
PICTURE = re.compile(r"\.(?:jpe?g|png)$", re.I)
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
OLD_NEWS = re.compile(r"^/(?:naujienos-)?\d{4}-m/([^/]+)/?$")

# ---------- editor (Lexical) nodes, in the shape the CMS stores them

BLOCK = {"format": "", "indent": 0, "version": 1, "direction": None}


def text_node(s: str, bold: bool = False, italic: bool = False) -> dict:
    return {
        "type": "text", "text": s, "format": (1 if bold else 0) | (2 if italic else 0),
        "mode": "normal", "style": "", "detail": 0, "version": 1,
    }  # fmt: skip


class Links:
    """Decides what happens to each link found in old text."""

    def __init__(self, redirects: dict[str, str], news: dict[str, str]):
        self.redirects, self.news = redirects, news
        self.kept = self.moved = self.dropped = 0

    def resolve(self, target: str) -> str | None:
        parts = urlsplit(target)
        if parts.scheme in ("mailto", "tel"):
            self.kept += 1
            return target
        if parts.scheme not in ("http", "https"):
            self.dropped += 1
            return None
        if parts.hostname not in OLD_HOSTS:
            self.kept += 1
            return target
        path = parts.path if parts.path.endswith("/") or "." in parts.path.rsplit("/", 1)[-1] else parts.path + "/"
        new = self.redirects.get(path) or self.news.get(path)
        if new:
            self.moved += 1
            return new
        self.dropped += 1
        return None


def inline(runs: list[dict], links: Links) -> list[dict]:
    out: list[dict] = []
    for run in runs:
        s = run.get("s", "")
        if not s:
            continue
        node = text_node(s, bool(run.get("b")), bool(run.get("i")))
        url = links.resolve(run["a"]) if run.get("a") else None
        if url:
            out.append({
                "type": "link", "version": 3, "format": "", "indent": 0, "direction": None,
                "fields": {"url": url, "newTab": False, "linkType": "custom"}, "children": [node],
            })  # fmt: skip
        else:
            out.append(node)
    return out


def paragraph(children: list[dict]) -> dict:
    return {"type": "paragraph", **BLOCK, "textStyle": "", "textFormat": 0, "children": children}


def list_node(items: list[dict], ordered: bool, links: Links) -> dict:
    """Old lists come flat with a depth per item; the editor nests a deeper list inside an item of its own."""

    def build(start: int, depth: int) -> tuple[dict, int]:
        children: list[dict] = []
        i = start
        while i < len(items) and items[i].get("depth", 0) >= depth:
            if items[i].get("depth", 0) > depth:
                nested, i = build(i, items[i].get("depth", 0))
                children.append({"type": "listitem", **BLOCK, "value": len(children) + 1, "children": [nested]})
                continue
            children.append(
                {"type": "listitem", **BLOCK, "value": len(children) + 1, "children": inline(items[i]["c"], links)}
            )
            i += 1
        node = {
            "type": "list", **BLOCK, "start": 1, "children": children,
            "tag": "ol" if ordered else "ul", "listType": "number" if ordered else "bullet",
        }  # fmt: skip
        return node, i

    return build(0, min((it.get("depth", 0) for it in items), default=0))[0]


def table_node(rows: list[list[list[dict]]], links: Links) -> dict:
    def all_bold(row: list[list[dict]]) -> bool:
        runs = [r for cell in row for r in cell if r.get("s", "").strip()]
        return bool(runs) and all(r.get("b") for r in runs)

    out = []
    for n, row in enumerate(rows):
        header = 1 if n == 0 and len(rows) > 1 and all_bold(row) else 0
        cells = [
            {
                "type": "tablecell", **BLOCK, "colSpan": 1, "rowSpan": 1, "headerState": header,
                "backgroundColor": None, "children": [paragraph(inline(cell, links))],
            }
            for cell in row
        ]  # fmt: skip
        out.append({"type": "tablerow", **BLOCK, "children": cells})
    return {"type": "table", **BLOCK, "children": out}


def body_nodes(blocks: list[dict], links: Links, left: dict) -> list[dict]:
    nodes: list[dict] = []
    for b in blocks:
        t = b["t"]
        if t == "p":
            children = inline(b["c"], links)
            if children:
                nodes.append(paragraph(children))
        elif t == "h":
            level = min(4, max(2, int(b.get("level", 2))))
            nodes.append({"type": "heading", **BLOCK, "tag": f"h{level}", "children": inline(b["c"], links)})
        elif t == "list" and b.get("items"):
            nodes.append(list_node(b["items"], bool(b.get("ordered")), links))
        elif t == "table" and b.get("rows"):
            nodes.append(table_node(b["rows"], links))
        elif t in ("image", "video"):
            left[t] = left.get(t, 0) + 1
    return nodes


def rich(nodes: list[dict]) -> dict | None:
    return {"root": {"type": "root", **BLOCK, "children": nodes}} if nodes else None


# ---------- introduction

SENTENCE_END = re.compile(r"[.!?…][\"”“')\]]*\s+(?=[A-ZĄČĘĖĮŠŲŪŽ„\"“(\d])")
# "2026 m. sausio", "gen. Jonas", "plk. ltn.": a full stop that does not end a sentence.
ABBREVIATION = re.compile(r"(?:\b(?:m|d|val|min|pvz|kt|t|pan|gen|plk|ltn|mjr|kpt|vyr|srž|št|dr|doc|prof|g|pr|nr|a|š|tūkst|mln|proc)|\b[A-ZĄČĘĖĮŠŲŪŽ])\.[\"”“')\]]*\s+$", re.I)  # fmt: skip


def split_lead(runs: list[dict]) -> tuple[str, list[dict]]:
    """The opening sentences of a paragraph (at most LEAD_MAX characters) and the runs that follow them."""
    full = "".join(r.get("s", "") for r in runs)
    text = full.strip()
    if len(text) <= LEAD_MAX:
        return re.sub(r"\s+", " ", text), []
    cut = 0
    for m in SENTENCE_END.finditer(full):
        if m.end() - (len(full) - len(full.lstrip())) > LEAD_MAX + 1:
            break
        if not ABBREVIATION.search(full[: m.end()]):
            cut = m.end()
    if cut == 0:
        # One very long sentence: the introduction is cut at a word and the whole paragraph stays in the text.
        short = text[: LEAD_MAX - 1].rsplit(" ", 1)[0].rstrip(",;:–- ")
        return re.sub(r"\s+", " ", short) + "…", runs
    rest: list[dict] = []
    pos = 0
    for r in runs:
        s = r.get("s", "")
        if pos + len(s) > cut:
            tail = s[max(0, cut - pos) :]
            if tail.strip() or rest:
                rest.append({**r, "s": tail.lstrip() if not rest else tail})
        pos += len(s)
    return re.sub(r"\s+", " ", full[:cut].strip()), rest


# ---------- records


def at(day: str, hour: int) -> str:
    y, m, d = (int(x) for x in day.split("-"))
    return datetime(y, m, d, hour, tzinfo=VILNIUS).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def convert(row: dict, links: Links, left: dict) -> dict | None:
    slug = row["path"].rstrip("/").rsplit("/", 1)[-1]
    blocks = list(row["blocks"])
    first = next((i for i, b in enumerate(blocks) if b["t"] == "p" and "".join(r.get("s", "") for r in b["c"]).strip()), None)
    if not SLUG.match(slug) or not row.get("date") or not row.get("title", "").strip() or first is None:
        return None
    lead, rest = split_lead(blocks[first]["c"])
    blocks[first : first + 1] = [{"t": "p", "c": rest}] if rest else []
    return {
        "source": row["url"], "slug": slug, "title": row["title"].strip(), "date": row["date"],
        "lead": lead, "body": rich(body_nodes(blocks, links, left)),
        "pictures": pictures(row, left), "files": files(row, left),
    }  # fmt: skip


def on_old_site(url: str, pattern: re.Pattern[str]) -> bool:
    parts = urlsplit(url)
    return parts.hostname in OLD_HOSTS and bool(pattern.search(parts.path))


PDF = re.compile(r"\.pdf$", re.I)


def pictures(row: dict, left: dict) -> list[str]:
    """The story's own pictures, in the old page's order, each once."""
    urls = list(dict.fromkeys(i["src"] for i in row.get("images", []) if on_old_site(i.get("src", ""), PICTURE)))
    left["pictures beyond the gallery limit"] = left.get("pictures beyond the gallery limit", 0) + max(0, len(urls) - GALLERY_MAX - 1)
    return urls[: GALLERY_MAX + 1]


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def files(row: dict, left: dict) -> list[dict]:
    """PDF documents a story or event links to."""
    out: dict[str, dict] = {}
    for d in row.get("documents", []):
        if not on_old_site(d.get("url", ""), PDF):
            left["documents that are not PDF"] = left.get("documents that are not PDF", 0) + 1
            continue
        out.setdefault(d["url"], {"url": d["url"], "title": clean(d.get("text", ""))[:TITLE_MAX]})
    return list(out.values())


def block_runs(block: dict) -> list[list[dict]]:
    """The pieces of text in a block, one list per line of the page (paragraph, list item, table cell)."""
    t = block["t"]
    if t in ("p", "h"):
        return [block["c"]]
    if t == "list":
        return [item.get("c", []) for item in block.get("items", [])]
    if t == "table":
        return [cell for row in block.get("rows", []) for cell in row]
    return []


def page_documents(rows: list[dict], redirects: dict[str, str], left: dict) -> list[dict]:
    """PDF documents the old Lithuanian pages link to, with the new page and the heading they stood under."""
    out: list[dict] = []
    seen: set[tuple[str, str]] = set()

    def skip(why: str) -> None:
        left[why] = left.get(why, 0) + 1

    for row in rows:
        if row.get("lang") != "lt" or row.get("kind") != "page" or "duplicate_of" in row:
            continue
        page = redirects.get(row["path"])
        group = ""
        for block in row["blocks"]:
            if block["t"] == "h":
                group = clean("".join(r.get("s", "") for r in block["c"]))[:120]
                continue
            for line in block_runs(block):
                whole = clean("".join(r.get("s", "") for r in line))
                for run in line:
                    url = run.get("a", "")
                    if not url or urlsplit(url).hostname not in OLD_HOSTS or "/uploads/" not in url:
                        continue
                    text = clean(run.get("s", ""))
                    if not PDF.search(urlsplit(url).path):
                        skip("documents that are not PDF")
                    elif text.upper() == "CV":
                        skip('documents called "CV"')
                    elif not page or not re.fullmatch(r"/(?:[a-z0-9]+(?:-[a-z0-9]+)*/)*", page):
                        skip("documents on pages without a new address")
                    elif (page, url) in seen:
                        skip("documents linked twice from one page")
                    else:
                        seen.add((page, url))
                        # "PDF" or "II dalis" alone says nothing: keep the line it stood in.
                        # The line it stood in names it best ("Author (2010). Title"); a long paragraph does not.
                        others = sum(1 for r in line if r.get("a") and PDF.search(urlsplit(r["a"]).path)) > 1
                        if whole and len(whole) <= TITLE_MAX and whole != text:
                            title = f"{whole} ({text})" if others and text and not whole.startswith(text) else whole
                        else:
                            title = text or whole
                        out.append({"source": row["url"], "url": url, "title": title[:TITLE_MAX], "page": page, "group": group})
    return out


def read_redirects(path: Path) -> dict[str, str]:
    out: dict[str, str] = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            cells = line.split("\t")
            if len(cells) == 2 and not line.startswith("#"):
                out[cells[0].strip()] = cells[1].strip()
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("content", type=Path, help="extracted/content.jsonl from the crawl folder")
    ap.add_argument("-o", "--out", type=Path, required=True, help="where to write the import file (outside the repository)")
    ap.add_argument("--redirects", type=Path, default=Path(__file__).resolve().parent.parent / "deploy" / "redirects.tsv")
    args = ap.parse_args()

    rows = [json.loads(line) for line in args.content.read_text(encoding="utf-8").splitlines() if line.strip()]
    wanted = [r for r in rows if r.get("lang") == "lt" and r.get("kind") in ("news", "event") and "duplicate_of" not in r]
    # Where each old story lives on the new site, for links from one story to another.
    news_paths = {
        r["path"]: f"/naujienos/{r['date'][:4]}/{OLD_NEWS.match(r['path']).group(1)}/"
        for r in wanted
        if r["kind"] == "news" and r.get("date") and OLD_NEWS.match(r["path"])
    }
    redirects = read_redirects(args.redirects)
    links = Links(redirects, news_paths)
    left: dict[str, int] = {}
    news, events, skipped = [], [], []
    for r in wanted:
        doc = convert(r, links, left)
        if doc is None:
            skipped.append(r["url"])
            continue
        day = doc.pop("date")
        if r["kind"] == "news":
            news.append({**doc, "publishedAt": at(day, 12), "category": "academy"})
        else:
            doc["summary"] = doc.pop("lead")
            events.append({**doc, "startsAt": at(day, 0)})
    news.sort(key=lambda d: d["publishedAt"])
    events.sort(key=lambda d: d["startsAt"])
    # Old stories whose address names one year and whose date falls in another: the pattern redirect would miss them.
    documents = page_documents(rows, redirects, left)
    odd = sorted(p for p, new in news_paths.items() if re.search(r"(\d{4})-m/", p).group(1) != new.split("/")[2])
    report = {
        "news": len(news), "events": len(events), "skipped (no text, date or usable address)": skipped,
        "pictures in stories and events": sum(len(d["pictures"]) for d in news + events),
        "documents in stories and events": sum(len(d["files"]) for d in news + events),
        "documents for pages": len(documents),
        "pages that get documents": dict(sorted(((p, sum(d["page"] == p for d in documents)) for p in {d["page"] for d in documents}), key=lambda kv: -kv[1])),
        "left out": {k: v for k, v in sorted(left.items()) if v and k not in ("image",)},
        "links kept": links.kept, "links pointed to new pages": links.moved, "links dropped": links.dropped,
        "stories that need their own redirect line": odd,
    }  # fmt: skip
    args.out.write_text(json.dumps({"news": news, "events": events, "documents": documents, "report": report}, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
