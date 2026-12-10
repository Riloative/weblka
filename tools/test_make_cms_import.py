"""Tests for make-cms-import.py. Run: python3 -m unittest discover -s tools -p 'test_*.py'"""

import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("make_cms_import", Path(__file__).with_name("make-cms-import.py"))
assert spec and spec.loader
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

OLD = "https://www.lka.lt/uploads/"


class Pictures(unittest.TestCase):
    def test_own_pictures_once_in_order(self) -> None:
        row = {"images": [{"src": OLD + "b.JPG"}, {"src": OLD + "a.png"}, {"src": OLD + "b.JPG"},
                          {"src": "https://elsewhere.example/c.jpg"}, {"src": OLD + "icon.svg"}]}  # fmt: skip
        self.assertEqual(m.pictures(row, {}), [OLD + "b.JPG", OLD + "a.png"])

    def test_gallery_limit(self) -> None:
        left: dict = {}
        row = {"images": [{"src": f"{OLD}{i}.jpg"} for i in range(70)]}
        self.assertEqual(len(m.pictures(row, left)), m.GALLERY_MAX + 1)
        self.assertEqual(left["pictures beyond the gallery limit"], 9)


class PageDocuments(unittest.TestCase):
    def rows(self) -> list[dict]:
        link = lambda text, name: {"s": text, "a": OLD + name}  # noqa: E731
        return [{
            "url": "https://www.lka.lt/ataskaitos/", "path": "/ataskaitos/", "lang": "lt", "kind": "page",
            "blocks": [
                {"t": "p", "c": [link("Strategija iki 2030 metų", "s.pdf")]},
                {"t": "h", "level": 3, "c": [{"s": "2026 m."}]},
                {"t": "p", "c": [{"s": "Metinė ataskaita "}, link("PDF", "a.pdf")]},
                {"t": "list", "items": [{"c": [link("I dalis", "1.pdf"), {"s": " ir "}, link("II dalis", "2.pdf")]}]},
                {"t": "p", "c": [link("CV", "cv.pdf"), link("Forma", "f.docx"), link("Strategija dar kartą", "s.pdf")]},
            ],
        }, {
            "url": "https://www.lka.lt/kitas/", "path": "/kitas/", "lang": "lt", "kind": "page",
            "blocks": [{"t": "p", "c": [link("Be naujo puslapio", "x.pdf")]}],
        }, {
            "url": "https://www.lka.lt/en/reports/", "path": "/en/reports/", "lang": "en", "kind": "page",
            "blocks": [{"t": "p", "c": [link("English page", "e.pdf")]}],
        }]  # fmt: skip

    def test_page_group_and_title(self) -> None:
        left: dict = {}
        docs = m.page_documents(self.rows(), {"/ataskaitos/": "/administracine-informacija/"}, left)
        self.assertEqual(
            [(d["title"], d["group"], d["page"]) for d in docs],
            [
                ("Strategija iki 2030 metų", "", "/administracine-informacija/"),
                ("Metinė ataskaita PDF", "2026 m.", "/administracine-informacija/"),
                ("I dalis ir II dalis", "2026 m.", "/administracine-informacija/"),
                ("I dalis ir II dalis (II dalis)", "2026 m.", "/administracine-informacija/"),
            ],
        )
        self.assertEqual(left, {
            'documents called "CV"': 1, "documents that are not PDF": 1,
            "documents linked twice from one page": 1, "documents on pages without a new address": 1,
        })  # fmt: skip


if __name__ == "__main__":
    unittest.main()
