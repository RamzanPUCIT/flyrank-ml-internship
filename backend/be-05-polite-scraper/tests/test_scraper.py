"""Offline tests: parsing, validation, politeness and surviving broken pages (no network)."""
import json

import pytest
import requests

import scraper

PAGE = """<html><body>{}</body></html>"""
POD = '<article class="product_pod"><h3><a href="{0}/index.html" title="t">t</a></h3></article>'
BOOK = """<html><body><ul class="breadcrumb"><li><a href="/">Home</a></li><li><a href="/b">Books</a></li>
<li><a href="/c">Poetry</a></li><li class="active">{title}</li></ul>
<div class="product_main"><h1>{title}</h1><p class="price_color">{price}</p>
<p class="instock availability">  In stock (22 available) </p><p class="star-rating Three"></p></div>
<table class="table table-striped"><tr><th>UPC</th><td>{upc}</td></tr></table></body></html>"""


class FakeResponse:
    def __init__(self, text="", status=200):
        self.text, self.status_code, self.encoding = text, status, None

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"{self.status_code} Error")


class FakeSession:
    """Serves a 3-page catalogue with 2 books each, one book with a bad price, and 404 for anything else."""
    def __init__(self, robots=None):
        self.headers, self.calls = {}, []
        self.pages = {"robots.txt": FakeResponse(robots, 200) if robots else FakeResponse("", 404)}
        for n in range(1, 4):
            self.pages[f"catalogue/page-{n}.html"] = FakeResponse(PAGE.format("".join(POD.format(f"book-{n}{i}") for i in (1, 2))))
            for i in (1, 2):
                price = "Â£oops" if (n, i) == (2, 2) else f"Â£{n}{i}.50"
                self.pages[f"catalogue/book-{n}{i}/index.html"] = FakeResponse(BOOK.format(title=f"Book {n}{i}", price=price, upc=f"{n}{i}" * 8))

    def get(self, url, timeout=None):
        self.calls.append(url)
        return self.pages.get(url.replace(scraper.BASE, ""), FakeResponse("", 404))


def fetcher(tmp_path, session):
    return scraper.PoliteFetcher(delay=0.5, cache_dir=tmp_path / "cache", session=session, sleep=lambda s: None)


def test_parsers():
    assert scraper.parse_price("Â£51.77") == 51.77 and scraper.parse_price("free") is None
    assert scraper.parse_stock(" In stock (22 available) ") == 22 and scraper.parse_stock("Out of stock") == 0


def test_full_run_survives_bad_data_and_broken_page(tmp_path):
    s = FakeSession()
    broken = scraper.BASE + "catalogue/missing_999/index.html"
    report = scraper.run(fetcher(tmp_path, s), pages=3, extra_urls=[broken], out_dir=tmp_path / "out")
    assert report["book_links_found"] == 6 and report["books_valid"] == 5 and report["books_rejected"] == 1
    assert report["pages_failed"] == 1 and "404" in report["failures"][0]["error"]
    books = json.loads((tmp_path / "out" / "books.json").read_text())
    assert books[0] == {"title": "Book 11", "price_gbp": 11.5, "in_stock": 22, "rating": 3, "upc": "11" * 8,
                        "category": "Poetry", "url": scraper.BASE + "catalogue/book-11/index.html"}
    rejects = json.loads((tmp_path / "out" / "rejects.json").read_text())
    assert rejects[0]["problems"][0].startswith("price_gbp")
    assert s.headers["User-Agent"] == scraper.USER_AGENT


def test_second_run_uses_cache(tmp_path):
    s = FakeSession()
    scraper.run(fetcher(tmp_path, s), out_dir=tmp_path / "out")
    first = len(s.calls)
    report = scraper.run(fetcher(tmp_path, s), out_dir=tmp_path / "out")
    assert report["cache_hits"] == 9 and len(s.calls) - first == 1  # only robots.txt is asked again


def test_robots_disallow_is_respected(tmp_path):
    s = FakeSession(robots="User-agent: *\nDisallow: /catalogue/")
    report = scraper.run(fetcher(tmp_path, s), out_dir=tmp_path / "out")
    assert report["books_valid"] == 0 and all("PermissionError" in f["error"] for f in report["failures"])
    assert not any("catalogue" in c for c in s.calls)


def test_waits_between_requests(tmp_path):
    waits = []
    f = scraper.PoliteFetcher(delay=1.0, cache_dir=tmp_path / "c", session=FakeSession(), sleep=waits.append)
    f.load_robots()
    for n in (1, 2, 3):
        f.get(scraper.BASE + f"catalogue/page-{n}.html")
    assert len(waits) == 2 and all(w > 0.9 for w in waits)
