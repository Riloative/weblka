#!/usr/bin/env python3
"""Turn the pages saved by crawl-old-site.py into structured content.

Reads   <crawl>/pages.jsonl and <crawl>/pages/*.html
Writes  <crawl>/extracted/content.jsonl   one line per page that has content
        <crawl>/extracted/report.txt      counts, and what was left out and why

Nothing is fetched: this only reads the crawl folder. Needs Python 3 only.

Each line of content.jsonl:
  url, path, lang, kind, title, date (news and events), breadcrumb, menu,
  blocks (the text, see below), images, documents, links, videos

kind is one of: home, news, event, news-list, page, gallery, publications, archive.

blocks is a list. Each block is one of
  {"t": "h", "level": 2-4, "c": runs}
  {"t": "p", "c": runs}
  {"t": "list", "ordered": bool, "items": [{"depth": n, "c": runs}]}
  {"t": "table", "rows": [[runs, ...], ...]}
  {"t": "image", "src": ..., "alt": ...}
  {"t": "video", "src": ...}
runs is a list of {"s": text} with optional "b" (bold), "i" (italic), "a" (link target).

The output holds whatever the public site holds, names and contact details included.
It must never be committed to the repository.
"""

from __future__ import annotations

import argparse
import collections
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

SITE_SUFFIX = re.compile(r"\s+[-–|]\s+Generolo Jono Žemaičio Lietuvos Karo Akademija\s*$", re.I)

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
# Never content.
DROP = {"script", "style", "svg", "noscript", "aside", "nav", "form", "button", "select", "textarea", "template", "head"}
DROP_CLASSES = {"like-box", "path-container", "news-date", "news-action", "mobile-menu-toggler", "cookie-section"}
BLOCK = {
    "address", "article", "blockquote", "center", "dd", "div", "dl", "dt", "fieldset", "figcaption", "figure",
    "footer", "header", "main", "section", "tbody", "thead", "tfoot", "tr", "td", "th",
}  # fmt: skip
HEADINGS = {"h1": 2, "h2": 2, "h3": 3, "h4": 4, "h5": 4, "h6": 4}
IMAGE_EXT = (".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg")
DOC_EXT = (".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".rtf", ".zip")

NEWS_PATH = re.compile(r"^/(\d{4}-m|naujienos-\d{4}-m|news-archive-\d{4}|news-\d{4}|\d{4})/[^/]+/?$")
NEWS_LIST_PATH = re.compile(r"^/(\d{4}-m|naujienos-\d{4}-m|news-archive-\d{4}|news-\d{4}|renginiai|events)/?$")
EVENT_PATH = re.compile(r"^/(renginiai|events)/[^/]+/?$")
PUBLICATION_PATH = re.compile(r"^/(produktai|products|product)(/|$)")
ARCHIVE_PATH = re.compile(r"^/uploads/.+\.html?$", re.I)


# ----------------------------------------------------------------------------------------------------------------
# A small tree, because the standard library has no HTML tree builder.


class Node:
    __slots__ = ("tag", "attrs", "children", "parent")

    def __init__(self, tag: str, attrs: dict[str, str], parent: "Node | None") -> None:
        self.tag = tag
        self.attrs = attrs
        self.children: list[Node | str] = []
        self.parent = parent

    def classes(self) -> set[str]:
        return set((self.attrs.get("class") or "").split())

    def walk(self):
        for child in self.children:
            if isinstance(child, Node):
                yield child
                yield from child.walk()

    def find(self, tag: str | None = None, cls: str | None = None) -> "Node | None":
        for node in self.walk():
            if (tag is None or node.tag == tag) and (cls is None or cls in node.classes()):
                return node
        return None

    def text(self) -> str:
        parts: list[str] = []

        def collect(node: Node) -> None:
            for child in node.children:
                if isinstance(child, str):
                    parts.append(child)
                elif child.tag == "br":
                    parts.append(" ")
                elif child.tag not in DROP:
                    collect(child)

        collect(self)
        return squeeze("".join(parts))


class TreeBuilder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", {}, None)
        self.current = self.root

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        # A paragraph cannot hold another paragraph or a list item another item: close the open one.
        if tag in ("p", "li", "tr", "td", "th"):
            same = {"p": ("p",), "li": ("li",), "tr": ("tr",), "td": ("td", "th"), "th": ("td", "th")}[tag]
            stop = {"p": BLOCK | {"li", "ul", "ol", "table"}, "li": {"ul", "ol"}, "tr": {"table"}, "td": {"tr"}, "th": {"tr"}}[tag]
            node: Node | None = self.current
            while node is not None and node.tag not in stop and node.tag != "#root":
                if node.tag in same:
                    self.current = node.parent or self.root
                    break
                node = node.parent
        node = Node(tag, {k: (v or "") for k, v in attrs}, self.current)
        self.current.children.append(node)
        if tag not in VOID:
            self.current = node

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.current.children.append(Node(tag, {k: (v or "") for k, v in attrs}, self.current))

    def handle_endtag(self, tag: str) -> None:
        node: Node | None = self.current
        while node is not None and node.tag != "#root":
            if node.tag == tag:
                self.current = node.parent or self.root
                return
            node = node.parent
        # An end tag with no matching start: ignore.

    def handle_data(self, data: str) -> None:
        self.current.children.append(data)


def parse(html: str) -> Node:
    builder = TreeBuilder()
    builder.feed(html)
    builder.close()
    return builder.root


def decode(body: bytes) -> str:
    try:
        return body.decode("utf-8")
    except UnicodeDecodeError:
        pass
    m = re.search(rb"<meta[^>]+charset=[\"']?([\w-]+)", body[:4000], re.I)
    for name in ([m.group(1).decode("ascii", "replace")] if m else []) + ["windows-1257"]:
        try:
            return body.decode(name)
        except (LookupError, UnicodeDecodeError):
            continue
    return body.decode("utf-8", "replace")


# ----------------------------------------------------------------------------------------------------------------
# Text helpers


def squeeze(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace(" ", " ")).strip()


def protected_email(encoded: str) -> str | None:
    """The address behind the site's e-mail scrambling (what every visitor's browser shows)."""
    try:
        raw = bytes.fromhex(encoded)
    except ValueError:
        return None
    if len(raw) < 4:
        return None
    text = bytes(b ^ raw[0] for b in raw[1:]).decode("utf-8", "replace")
    return text if re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", text) else None


def is_hidden(node: Node) -> bool:
    style = (node.attrs.get("style") or "").replace(" ", "").lower()
    return "display:none" in style or "hidden" in node.attrs


def absolute(base: str, href: str) -> str:
    return urljoin(base, href.strip())


def same_site(url: str, base: str) -> bool:
    strip = lambda host: host.lower().removeprefix("www.")  # noqa: E731
    return strip(urlsplit(url).netloc) == strip(urlsplit(base).netloc)


def path_ext(url: str) -> str:
    path = urlsplit(url).path.lower()
    name = path.rsplit("/", 1)[-1]
    return "." + name.rsplit(".", 1)[-1] if "." in name else ""


# ----------------------------------------------------------------------------------------------------------------
# Tree -> blocks


class Blocks:
    """Walks the content part of a page and collects blocks, images, documents and links."""

    def __init__(self, base: str) -> None:
        self.base = base
        self.blocks: list[dict] = []
        self.runs: list[dict] = []
        self.images: list[dict] = []
        self.documents: list[dict] = []
        self.links: list[str] = []
        self.videos: list[str] = []
        self._seen_images: set[str] = set()

    # -- inline text ----------------------------------------------------------------------------------------------

    def _add(self, text: str, bold: bool, italic: bool, href: str | None) -> None:
        if not text:
            return
        run: dict = {"s": text}
        if bold:
            run["b"] = 1
        if italic:
            run["i"] = 1
        if href:
            run["a"] = href
        last = self.runs[-1] if self.runs else None
        if last and {k: v for k, v in last.items() if k != "s"} == {k: v for k, v in run.items() if k != "s"}:
            last["s"] += text
        else:
            self.runs.append(run)

    def _take_runs(self) -> list[dict]:
        runs, self.runs = self.runs, []
        return tidy(runs)

    def flush(self) -> None:
        runs = self._take_runs()
        if runs:
            self.blocks.append({"t": "p", "c": runs})

    # -- links, images --------------------------------------------------------------------------------------------

    def _href(self, node: Node) -> str | None:
        href = (node.attrs.get("href") or "").strip()
        if "data-cfemail" in node.attrs:
            mail = protected_email(node.attrs["data-cfemail"])
            return "mailto:" + mail if mail else None
        if "/cdn-cgi/l/email-protection" in href:
            mail = protected_email(href.split("#", 1)[1]) if "#" in href else None
            return "mailto:" + mail if mail else None
        if not href or href.startswith(("#", "javascript:")):
            return None
        if href.startswith(("mailto:", "tel:")):
            return href
        url = absolute(self.base, href)
        if same_site(url, self.base):
            ext = path_ext(url)
            if ext in DOC_EXT:
                self.documents.append({"url": url, "text": node.text()})
            elif ext not in IMAGE_EXT and url not in self.links:
                self.links.append(url)
        return url

    def _image(self, node: Node) -> None:
        src = (node.attrs.get("src") or "").strip()
        if not src or src.startswith("data:") or "images/icons/" in src:
            return
        # The full-size picture is the target of the link around the thumbnail.
        parent = node.parent
        while parent is not None:
            if parent.tag == "a" and path_ext(parent.attrs.get("href", "")) in IMAGE_EXT:
                src = parent.attrs["href"]
                break
            parent = parent.parent
        url = absolute(self.base, src)
        if url in self._seen_images:
            return
        self._seen_images.add(url)
        self.flush()
        image = {"src": url, "alt": squeeze(node.attrs.get("alt") or "")}
        self.images.append(image)
        self.blocks.append({"t": "image", **image})

    # -- the walk -------------------------------------------------------------------------------------------------

    def walk(self, node: Node, bold: bool = False, italic: bool = False, href: str | None = None) -> None:
        for child in node.children:
            if isinstance(child, str):
                self._add(re.sub(r"\s+", " ", child.replace(" ", " ")), bold, italic, href)
                continue
            tag = child.tag
            # The old theme's fold-out sections keep their headings in buttons.
            toggler = tag == "button" and any("toggler" in c for c in child.classes() - {"mobile-menu-toggler"})
            if (tag in DROP and not toggler) or is_hidden(child) or child.classes() & DROP_CLASSES:
                continue
            if tag == "br":
                self._add("\n", bold, italic, href)
            elif tag == "img":
                self._image(child)
            elif tag == "iframe":
                src = (child.attrs.get("src") or "").strip()
                if src:
                    self.flush()
                    url = absolute(self.base, src)
                    self.videos.append(url)
                    self.blocks.append({"t": "video", "src": url})
            elif tag in HEADINGS or toggler or self._is_title(child):
                self.flush()
                self.walk(child, False, False, href)
                runs = self._take_runs()
                if runs:
                    self.blocks.append({"t": "h", "level": HEADINGS.get(tag, 3), "c": runs})
            elif tag in ("ul", "ol"):
                self.flush()
                items: list[dict] = []
                self._list(child, 0, items)
                if items:
                    self.blocks.append({"t": "list", "ordered": tag == "ol", "items": items})
            elif tag == "table":
                self.flush()
                self._table(child)
            elif tag == "p" or tag in BLOCK:
                self.flush()
                self.walk(child, bold, italic, href)
                self.flush()
            elif tag == "a":
                target = self._href(child)
                scrambled = "data-cfemail" in child.attrs or "email-protection" in child.attrs.get("href", "")
                if scrambled and target and ("protected" in child.text() or not child.text()):
                    self._add(target.removeprefix("mailto:"), bold, italic, target)
                else:
                    self.walk(child, bold, italic, target or href)
            elif tag in ("b", "strong"):
                self.walk(child, True, italic, href)
            elif tag in ("i", "em"):
                self.walk(child, bold, True, href)
            else:
                self.walk(child, bold, italic, href)

    @staticmethod
    def _is_title(node: Node) -> bool:
        """The old theme marks many headings as <div class="...title...">."""
        if node.tag != "div":
            return False
        if not any("title" in c for c in node.classes()):
            return False
        return not any(n.tag in BLOCK | {"p", "ul", "ol", "table", "img", "a"} for n in node.walk())

    def _list(self, node: Node, depth: int, items: list[dict]) -> None:
        for child in node.children:
            if not isinstance(child, Node):
                continue
            if child.tag in ("ul", "ol"):
                self._list(child, depth + 1, items)
                continue
            if child.tag != "li":
                continue
            nested = [n for n in child.children if isinstance(n, Node) and n.tag in ("ul", "ol")]
            saved, self.runs = self.runs, []
            saved_blocks, self.blocks = self.blocks, []
            holder = Node("li", {}, None)
            holder.children = [n for n in child.children if n not in nested]
            self.walk(holder)
            self.flush()
            inner, self.blocks, self.runs = self.blocks, saved_blocks, saved
            runs: list[dict] = []
            for block in inner:
                if block["t"] in ("p", "h"):
                    if runs:
                        runs.append({"s": "\n"})
                    runs.extend(block["c"])
            if runs:
                items.append({"depth": depth, "c": tidy(runs)})
            for sub in nested:
                self._list(sub, depth + 1, items)

    def _table(self, node: Node) -> None:
        rows: list[list[list[dict]]] = []
        for tr in node.walk():
            if tr.tag != "tr" or self._closest_table(tr) is not node:
                continue
            row: list[list[dict]] = []
            for cell in tr.children:
                if not isinstance(cell, Node) or cell.tag not in ("td", "th"):
                    continue
                saved, self.runs = self.runs, []
                saved_blocks, self.blocks = self.blocks, []
                self.walk(cell)
                self.flush()
                inner, self.blocks, self.runs = self.blocks, saved_blocks, saved
                runs: list[dict] = []
                for block in inner:
                    if "c" in block:
                        if runs:
                            runs.append({"s": "\n"})
                        runs.extend(block["c"])
                    elif block["t"] == "list":
                        for item in block["items"]:
                            if runs:
                                runs.append({"s": "\n"})
                            runs.extend(item["c"])
                row.append(tidy(runs))
            if any(row):
                rows.append(row)
        if not rows:
            return
        if max(len(r) for r in rows) == 1:
            # A one-column table was used for layout: it is just paragraphs.
            for row in rows:
                self.blocks.append({"t": "p", "c": row[0]})
        else:
            self.blocks.append({"t": "table", "rows": rows})

    @staticmethod
    def _closest_table(node: Node) -> Node | None:
        parent = node.parent
        while parent is not None and parent.tag != "table":
            parent = parent.parent
        return parent


def tidy(runs: list[dict]) -> list[dict]:
    """Trim the ends, collapse spaces, drop empty runs."""
    out: list[dict] = []
    for run in runs:
        text = re.sub(r" *\n *", "\n", re.sub(r"[ \t]+", " ", run["s"]))
        text = re.sub(r"\n{2,}", "\n", text)
        if not text:
            continue
        if out and out[-1]["s"].endswith((" ", "\n")) and text.startswith(" "):
            text = text.lstrip(" ")
        if text:
            out.append({**run, "s": text})
    while out and not out[0]["s"].strip():
        out.pop(0)
    while out and not out[-1]["s"].strip():
        out.pop()
    if out:
        out[0]["s"] = out[0]["s"].lstrip()
        out[-1]["s"] = out[-1]["s"].rstrip()
    return [r for r in out if r["s"]]


def plain(blocks: list[dict]) -> str:
    parts: list[str] = []
    for block in blocks:
        if "c" in block:
            parts.append("".join(r["s"] for r in block["c"]))
        elif block["t"] == "list":
            parts.extend("".join(r["s"] for r in item["c"]) for item in block["items"])
        elif block["t"] == "table":
            parts.extend("".join(r["s"] for r in cell) for row in block["rows"] for cell in row)
    return "\n".join(parts)


# ----------------------------------------------------------------------------------------------------------------
# One page


def kind_of(path: str, root: Node, blocks: list[dict]) -> str:
    if path in ("/", "/en/", "/en"):
        return "home"
    if ARCHIVE_PATH.match(path):
        return "archive"
    if PUBLICATION_PATH.match(path):
        return "publications"
    if EVENT_PATH.match(path):
        return "event"
    if NEWS_LIST_PATH.match(path):
        return "news-list"
    if NEWS_PATH.match(path):
        return "news"
    if root.find(cls="news-box") is not None and root.find(cls="news-date") is not None:
        return "news"
    images = sum(1 for b in blocks if b["t"] == "image")
    if images >= 4 and len(plain(blocks)) < 400:
        return "gallery"
    return "page"


def page_date(root: Node) -> str | None:
    box = root.find(cls="news-box")
    node = box.find(cls="news-date") if box is not None else None
    if node is None:
        return None
    m = re.search(r"(\d{4})\D+(\d{1,2})\D+(\d{1,2})", node.text())
    return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else None


def link_list(node: Node | None, base: str) -> list[dict]:
    out: list[dict] = []
    if node is None:
        return out
    for item in node.walk():
        if item.tag == "a" and item.attrs.get("href") and not item.attrs["href"].startswith("javascript:"):
            text = item.text()
            if text:
                entry = {"text": text, "url": absolute(base, item.attrs["href"])}
                parent = item.parent
                if parent is not None and "selected" in parent.classes():
                    entry["selected"] = True
                out.append(entry)
        elif item.tag == "span" and "lastitem" in item.classes() and item.text():
            out.append({"text": item.text()})
    return out


def extract(url: str, html: str) -> dict:
    root = parse(html)
    path = unquote(urlsplit(url).path) or "/"
    html_tag = root.find("html")
    lang = (html_tag.attrs.get("lang") if html_tag is not None else "") or ""

    main = root.find("main")
    scope = main if main is not None else (root.find("body") or root)

    title_node = scope.find("h1") or root.find("h1")
    title = title_node.text() if title_node is not None else ""
    if not title:
        head_title = root.find("title")
        title = SITE_SUFFIX.sub("", head_title.text()) if head_title is not None else ""

    # The first heading is the page title: it is reported separately, not repeated in the text.
    if title_node is not None and title_node.parent is not None:
        title_node.parent.children.remove(title_node)

    collector = Blocks(url)
    collector.walk(scope)
    collector.flush()
    blocks = collector.blocks

    record = {
        "url": url,
        "path": path,
        "lang": lang.lower()[:2],
        "kind": kind_of(path, root, blocks),
        "title": title,
        "date": page_date(root),
        "breadcrumb": link_list(root.find(cls="path"), url),
        "menu": link_list(root.find(cls="content-menu"), url),
        "blocks": blocks,
        "images": collector.images,
        "documents": collector.documents,
        "links": collector.links,
        "videos": collector.videos,
    }
    if record["date"] is None:
        del record["date"]
    return record


def problem(row: dict, html: str) -> str | None:
    """Why a saved page is not content, or None."""
    if row.get("status") != 200:
        return f"status {row.get('status')}"
    title = row.get("title") or ""
    if "Error console" in title:
        return "the old system's error page"
    path = unquote(urlsplit(row["url"]).path)
    if path.rstrip("/") in ("/error404", "/cookie-save", "/paieska", "/search", "/website-under-construction"):
        return "not a content page"
    if urlsplit(row["url"]).query:
        return "a list page with a filter"
    if "Puslapis nerastas" in title or "Page not found" in title:
        return "not-found page"
    return None


# ----------------------------------------------------------------------------------------------------------------


def main() -> int:
    ap = argparse.ArgumentParser(description="Turn the saved pages of the old site into structured content.")
    ap.add_argument("--crawl", default=str(Path.home() / "lka-crawl"), help="the crawl folder (default: ~/lka-crawl)")
    args = ap.parse_args()

    crawl = Path(args.crawl).expanduser()
    index = crawl / "pages.jsonl"
    if not index.exists():
        print(f"No {index}. Run tools/crawl-old-site.py first.", file=sys.stderr)
        return 1

    out_dir = crawl / "extracted"
    out_dir.mkdir(exist_ok=True)
    out_dir.chmod(0o700)

    rows: dict[str, dict] = {}
    for line in index.open(encoding="utf-8"):
        line = line.strip()
        if line:
            row = json.loads(line)
            rows[row["url"]] = row  # a later line for the same address replaces an earlier one

    kinds: collections.Counter[str] = collections.Counter()
    langs: collections.Counter[str] = collections.Counter()
    left_out: collections.Counter[str] = collections.Counter()
    empty: list[str] = []
    failed: list[str] = []
    totals: collections.Counter[str] = collections.Counter()
    seen_text: dict[str, str] = {}
    duplicates: list[tuple[str, str]] = []
    needed: set[str] = set()
    gallery_files: set[str] = set()

    with (out_dir / "content.jsonl").open("w", encoding="utf-8") as out:
        for url, row in rows.items():
            name = row.get("file")
            if not name:
                left_out[f"status {row.get('status')}"] += 1
                continue
            source = crawl / "pages" / name
            if not source.exists():
                left_out["saved file missing"] += 1
                continue
            html = decode(source.read_bytes())
            why = problem(row, html)
            if why:
                left_out[why] += 1
                continue
            try:
                record = extract(url, html)
            except Exception as error:  # one odd page must not stop the rest
                failed.append(f"{url}: {error!r}")
                continue
            text = plain(record["blocks"])
            if not text.strip() and not record["images"] and not record["videos"] and not record["documents"]:
                empty.append(url)
                left_out["no content"] += 1
                continue
            key = record["title"] + "\n" + text
            if len(text) > 200 and key in seen_text:
                duplicates.append((url, seen_text[key]))
                record["duplicate_of"] = seen_text[key]
            else:
                seen_text[key] = url
            kinds[record["kind"]] += 1
            langs[record["lang"] or "?"] += 1
            totals["characters of text"] += len(text)
            totals["images"] += len(record["images"])
            totals["document links"] += len(record["documents"])
            totals["videos"] += len(record["videos"])
            out.write(json.dumps(record, ensure_ascii=False) + "\n")
            if "duplicate_of" not in record:
                # Lists and the home page only repeat thumbnails of pictures that the stories have in full.
                if record["kind"] == "gallery":
                    gallery_files.update(i["src"] for i in record["images"])
                elif record["kind"] not in ("news-list", "home"):
                    needed.update(i["src"] for i in record["images"])
                needed.update(d["url"] for d in record["documents"])

    for name, urls in (("files-needed.txt", needed), ("files-galleries.txt", gallery_files - needed)):
        (out_dir / name).write_text("".join(u + "\n" for u in sorted(urls)), encoding="utf-8")

    lines = [f"Pages with content: {sum(kinds.values())}", "", "By kind:"]
    lines += [f"  {n:5}  {k}" for k, n in kinds.most_common()]
    lines += ["", "By language:"] + [f"  {n:5}  {k}" for k, n in langs.most_common()]
    lines += ["", "Totals:"] + [f"  {n:9}  {k}" for k, n in totals.most_common()]
    lines += ["", "Left out:"] + [f"  {n:5}  {k}" for k, n in left_out.most_common()]
    lines += ["", f"Same text at two addresses: {len(duplicates)}"] + [f"  {a}\n      = {b}" for a, b in duplicates]
    lines += ["", f"Pages with no content: {len(empty)}"] + [f"  {u}" for u in empty]
    lines += ["", f"Pages that could not be read: {len(failed)}"] + [f"  {f}" for f in failed]
    report = "\n".join(lines) + "\n"
    (out_dir / "report.txt").write_text(report, encoding="utf-8")

    cut = report.find("\nSame text at two addresses")
    print(report[:cut] if cut > 0 else report)
    print(f"Same text at two addresses: {len(duplicates)}. Pages with no content: {len(empty)}. Could not be read: {len(failed)}.")
    print(f"\nWritten: {out_dir / 'content.jsonl'} and report.txt next to it.")
    print(f"Files the content uses: {len(needed)} (files-needed.txt); photo galleries: {len(gallery_files - needed)} more (files-galleries.txt).")
    print("To hand it over:")
    print(f"  tar czf ~/lka-extracted.tar.gz -C {crawl} extracted")
    return 0


if __name__ == "__main__":
    sys.exit(main())
