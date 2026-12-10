"""Tests for extract-old-site.py. Run: python3 -m unittest discover -s tools -p 'test_*.py'"""

import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("extract_old_site", Path(__file__).with_name("extract-old-site.py"))
assert spec and spec.loader
x = importlib.util.module_from_spec(spec)
spec.loader.exec_module(x)

BASE = "https://old.example/2026-m/a-story/"


def scramble(address: str, key: int = 0x5A) -> str:
    return bytes([key] + [b ^ key for b in address.encode()]).hex()


def page(content: str, title: str = "A story", extra: str = "") -> str:
    return f"""<!doctype html><html lang="lt"><head><title>{title} - Site</title><style>p{{}}</style></head><body>
<header><nav><ul class="main-menu"><li><a href="/x/">Menu item</a></li></ul></nav></header>
<main>
 <section class="page-top-photo-section"><h1> {title} </h1>
  <div class="like-box"><a href="https://share.example/">Share</a></div>
  <div class="path-container"><ul class="path"><li><a href="/">Home</a></li><li><span class="lastitem">2026</span></li></ul>
   <div><a href="javascript:window.history.back();">Back</a></div></div>
 </section>
 <section><aside><ul class="content-menu"><li class="selected"><a href="/2026-m/">2026</a></li><li><a href="/2025-m/">2025</a></li></ul></aside>
  <div class="mainbar">{content}</div></section>
</main>{extra}
<footer><p>Footer text</p></footer><script>var a = "<p>not content</p>";</script></body></html>"""


def text_of(block: dict) -> str:
    return "".join(run["s"] for run in block["c"])


class ExtractTest(unittest.TestCase):
    def test_news_article(self) -> None:
        record = x.extract(
            BASE,
            page(
                """<div class="news-box"><div class="news-date"> 2026&nbsp;11&nbsp;13 </div>
                <a href="/uploads/news/id1/big.JPG" class="fancy"><img src="/Image.php?p=/1/small.JPG" alt=""></a>
                <p align="justify">First <strong>bold</strong> and <em>italic</em> text.</p><p></p>
                <p>See <a href="/uploads/Rules%202026.pdf">the rules</a> or <a href="/kaip-istoti/">how to apply</a>.</p>
                <a href="/uploads/news/id1/two.jpg"><a href="/uploads/news/id1/two.jpg" class="fancy"><picture>
                <source srcset="/Image.php?p=/2/two.jpg 2x"><img src="/Image.php?p=/3/two.jpg" alt="Parade"></picture></a></a>
                </div>"""
            ),
        )
        self.assertEqual(record["kind"], "news")
        self.assertEqual(record["lang"], "lt")
        self.assertEqual(record["title"], "A story")
        self.assertEqual(record["date"], "2026-11-13")
        self.assertEqual([b["text"] for b in record["breadcrumb"]], ["Home", "2026"])
        self.assertEqual(record["menu"][0], {"text": "2026", "url": "https://old.example/2026-m/", "selected": True})
        # Full-size pictures, each once; thumbnails are not listed.
        self.assertEqual(
            [i["src"] for i in record["images"]],
            ["https://old.example/uploads/news/id1/big.JPG", "https://old.example/uploads/news/id1/two.jpg"],
        )
        self.assertEqual(record["images"][1]["alt"], "Parade")
        paragraphs = [b for b in record["blocks"] if b["t"] == "p"]
        self.assertEqual(len(paragraphs), 2)  # the empty paragraph is dropped
        self.assertEqual(
            paragraphs[0]["c"],
            [{"s": "First "}, {"s": "bold", "b": 1}, {"s": " and "}, {"s": "italic", "i": 1}, {"s": " text."}],
        )
        self.assertEqual(record["documents"], [{"url": "https://old.example/uploads/Rules%202026.pdf", "text": "the rules"}])
        self.assertEqual(record["links"], ["https://old.example/kaip-istoti/"])
        # Menu, share links, footer and scripts are not content.
        everything = x.plain(record["blocks"])
        for unwanted in ("Menu item", "Share", "Back", "Footer", "not content", "2026 11 13"):
            self.assertNotIn(unwanted, everything)

    def test_scrambled_email_is_restored(self) -> None:
        code = scramble("info@old.example")
        record = x.extract(
            BASE,
            page(
                f"""<p>Write: <a href="/cdn-cgi/l/email-protection" class="__cf_email__" data-cfemail="{code}">[email&#160;protected]</a>
                or <a href="/cdn-cgi/l/email-protection#{code}">here</a></p>"""
            ),
        )
        runs = record["blocks"][0]["c"]
        self.assertEqual(runs[1], {"s": "info@old.example", "a": "mailto:info@old.example"})
        self.assertEqual(runs[3], {"s": "here", "a": "mailto:info@old.example"})
        self.assertNotIn("protected", x.plain(record["blocks"]))
        self.assertIsNone(x.protected_email("zz"))
        self.assertIsNone(x.protected_email(scramble("not an address")))

    def test_headings_lists_tables_video(self) -> None:
        record = x.extract(
            "https://old.example/studies/",
            page(
                """<h2>Section</h2><div class="tab-title second-title"> Step one </div>
                <ul><li>One</li><li>Two<ul><li>Two A</li></ul></li></ul>
                <ol><li><p>First</p></li></ol>
                <table><tr><th>Year</th><th>Places</th></tr><tr><td>2026</td><td><b>80</b></td></tr></table>
                <table><tr><td>Layout only</td></tr></table>
                <div style="display: none;">hidden</div><div align="center">Div as paragraph<br>second line</div>
                <p><iframe src="https://www.youtube.com/embed/abc"></iframe></p>"""
            ),
        )
        kinds = [b["t"] for b in record["blocks"]]
        self.assertEqual(kinds, ["h", "h", "list", "list", "table", "p", "p", "video"])
        self.assertEqual((record["blocks"][0]["level"], text_of(record["blocks"][0])), (2, "Section"))
        self.assertEqual((record["blocks"][1]["level"], text_of(record["blocks"][1])), (3, "Step one"))
        self.assertEqual(
            [(i["depth"], text_of(i)) for i in record["blocks"][2]["items"]], [(0, "One"), (0, "Two"), (1, "Two A")]
        )
        self.assertTrue(record["blocks"][3]["ordered"])
        self.assertEqual(record["blocks"][4]["rows"][1], [[{"s": "2026"}], [{"s": "80", "b": 1}]])
        self.assertEqual(text_of(record["blocks"][5]), "Layout only")
        self.assertEqual(text_of(record["blocks"][6]), "Div as paragraph\nsecond line")
        self.assertEqual(record["videos"], ["https://www.youtube.com/embed/abc"])
        self.assertEqual(record["kind"], "page")
        self.assertNotIn("date", record)

    def test_fold_out_sections_keep_their_headings(self) -> None:
        record = x.extract(
            "https://old.example/faq/",
            page(
                """<div class="accorditions-block"><div><button class="accord-toggler">Who can apply?</button>
                <div class="accord"><div><div>Citizens.</div></div></div></div></div><button class="other">Send</button>"""
            ),
        )
        self.assertEqual([(b["t"], text_of(b)) for b in record["blocks"]], [("h", "Who can apply?"), ("p", "Citizens.")])

    def test_kinds(self) -> None:
        gallery = "".join(f'<a href="/uploads/g/{n}.jpg"><img src="/Image.php?p=/{n}.jpg"></a>' for n in range(5))
        cases = {
            "https://old.example/": "home",
            "https://old.example/en/": "home",
            "https://old.example/renginiai/open-day/": "event",
            "https://old.example/renginiai/": "news-list",
            "https://old.example/naujienos-2023-m/": "news-list",
            "https://old.example/news-archive-2023/a-story/": "news",
            "https://old.example/produktai/leidiniai/": "publications",
            "https://old.example/uploads/Statutai/index.htm": "archive",
            "https://old.example/some-photos/": "gallery",
        }
        for url, kind in cases.items():
            self.assertEqual(x.extract(url, page(gallery))["kind"], kind, url)

    def test_unclosed_and_stray_tags(self) -> None:
        record = x.extract(BASE, page("<p>One<p>Two</span></p></div><ul><li>A<li>B</ul>"))
        self.assertEqual([text_of(b) for b in record["blocks"] if b["t"] == "p"], ["One", "Two"])
        self.assertEqual([text_of(i) for i in record["blocks"][-1]["items"]], ["A", "B"])

    def test_pages_that_are_not_content(self) -> None:
        self.assertEqual(x.problem({"url": "https://old.example/a/", "status": 404}, ""), "status 404")
        self.assertIsNotNone(x.problem({"url": "https://old.example/a/", "status": 200, "title": "CMS - Error console"}, ""))
        self.assertIsNotNone(x.problem({"url": "https://old.example/list/?page=2", "status": 200, "title": "List"}, ""))
        self.assertIsNotNone(x.problem({"url": "https://old.example/error404/", "status": 200, "title": "x"}, ""))
        self.assertIsNone(x.problem({"url": "https://old.example/a/", "status": 200, "title": "A"}, ""))

    def test_old_encodings(self) -> None:
        self.assertEqual(x.decode("Žemaitis".encode("utf-8")), "Žemaitis")
        self.assertEqual(x.decode("Žemaitis".encode("windows-1257")), "Žemaitis")
        self.assertEqual(x.decode(b'<meta charset="iso-8859-13">' + "Šilo".encode("iso-8859-13"))[-4:], "Šilo")


if __name__ == "__main__":
    unittest.main()
