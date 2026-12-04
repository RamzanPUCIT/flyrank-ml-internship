"""The polite scraper (BE-05): 3 catalogue pages -> 60 book pages -> clean, checked JSON.

Polite means: read robots.txt first, say who we are, go slowly, cache what we already have,
and never crash on one broken page. Every run ends with an honest report.
"""
import argparse
import json
import re
import time
from pathlib import Path
from urllib import robotparser
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup
from pydantic import BaseModel, Field, HttpUrl, ValidationError

BASE = "https://books.toscrape.com/"
USER_AGENT = "FlyRankInternScraper/1.0 (learning project; github.com/RamzanPUCIT/flyrank-ml-internship)"
RATINGS = {"One": 1, "Two": 2, "Three": 3, "Four": 4, "Five": 5}


class Book(BaseModel):
    title: str = Field(min_length=1)
    price_gbp: float = Field(gt=0)
    in_stock: int = Field(ge=0)
    rating: int = Field(ge=1, le=5)
    upc: str = Field(pattern=r"^[0-9a-f]{16}$")
    category: str = Field(min_length=1)
    url: HttpUrl


# ---------- parsing: messy HTML text -> real values ----------
def parse_price(text: str):
    """'£51.77' or 'Â£51.77' -> 51.77; anything without a number -> None."""
    m = re.search(r"\d+(?:\.\d+)?", text or "")
    return float(m.group()) if m else None


def parse_stock(text: str) -> int:
    """'In stock (22 available)' -> 22, 'Out of stock' -> 0."""
    text = " ".join((text or "").split())
    if not text.lower().startswith("in stock"):
        return 0
    m = re.search(r"\((\d+) available\)", text)
    return int(m.group(1)) if m else 1


def book_links(html: str, page_url: str) -> list[str]:
    soup = BeautifulSoup(html, "html.parser")
    return [urljoin(page_url, a["href"]) for a in soup.select("article.product_pod h3 a[href]")]


def parse_book(html: str, url: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    pick = lambda sel: (soup.select_one(sel).get_text(strip=True) if soup.select_one(sel) else "")
    rating_el = soup.select_one("div.product_main p.star-rating")
    rating = next((RATINGS[c] for c in (rating_el.get("class", []) if rating_el else []) if c in RATINGS), None)
    upc = next((td.get_text(strip=True) for th, td in
                ((r.th, r.td) for r in soup.select("table.table-striped tr") if r.th and r.td)
                if th.get_text(strip=True) == "UPC"), "")
    crumbs = soup.select("ul.breadcrumb li a")
    return {
        "title": pick("div.product_main h1"),
        "price_gbp": parse_price(pick("div.product_main p.price_color")),
        "in_stock": parse_stock(pick("div.product_main p.availability")),
        "rating": rating,
        "upc": upc,
        "category": crumbs[-1].get_text(strip=True) if len(crumbs) >= 3 else "",
        "url": url,
    }


# ---------- polite fetching ----------
class PoliteFetcher:
    def __init__(self, delay=1.0, cache_dir="cache", session=None, sleep=time.sleep):
        self.delay, self.sleep = delay, sleep
        self.cache = Path(cache_dir)
        self.cache.mkdir(parents=True, exist_ok=True)
        self.session = session or requests.Session()
        self.session.headers["User-Agent"] = USER_AGENT
        self.requests_made = self.cache_hits = 0
        self._last = 0.0
        self.robots = robotparser.RobotFileParser()
        self.robots_status = "not checked"

    def load_robots(self, base=BASE):
        try:
            r = self.session.get(urljoin(base, "robots.txt"), timeout=10)
            self.requests_made += 1
            if r.status_code == 200:
                self.robots.parse(r.text.splitlines())
                self.robots_status = "read"
            else:
                self.robots.parse([])  # no robots.txt: everything allowed
                self.robots_status = f"none (HTTP {r.status_code}) - all paths allowed"
        except requests.RequestException as exc:
            self.robots.parse(["User-agent: *", "Disallow: /"])  # cannot check -> do not scrape
            self.robots_status = f"unreachable ({exc.__class__.__name__}) - scraping blocked"

    def get(self, url: str) -> str:
        if not self.robots.can_fetch(USER_AGENT, url):
            raise PermissionError(f"robots.txt disallows {url}")
        path = self.cache / re.sub(r"[^A-Za-z0-9._-]+", "_", url.split("://", 1)[-1])
        if path.exists():
            self.cache_hits += 1
            return path.read_text(encoding="utf-8")
        for attempt in (1, 2):
            wait = self.delay - (time.monotonic() - self._last)
            if wait > 0:
                self.sleep(wait)
            self._last = time.monotonic()
            self.requests_made += 1
            try:
                r = self.session.get(url, timeout=10)
            except requests.RequestException:
                if attempt == 2:
                    raise
                self.sleep(self.delay * 2)
                continue
            if r.status_code >= 500 and attempt == 1:
                self.sleep(self.delay * 2)
                continue
            r.raise_for_status()
            r.encoding = "utf-8"
            path.write_text(r.text, encoding="utf-8")
            return r.text


# ---------- one run ----------
def run(fetcher: PoliteFetcher, pages=3, extra_urls=(), out_dir="out") -> dict:
    started = time.monotonic()
    fetcher.load_robots()
    books, rejects, failed, links = [], [], [], []
    for n in range(1, pages + 1):
        page_url = urljoin(BASE, f"catalogue/page-{n}.html")
        try:
            links += book_links(fetcher.get(page_url), page_url)
        except Exception as exc:  # one broken page must not stop the run
            failed.append({"url": page_url, "error": f"{exc.__class__.__name__}: {exc}"})
    for url in list(dict.fromkeys(links)) + list(extra_urls):
        try:
            raw = parse_book(fetcher.get(url), url)
        except Exception as exc:
            failed.append({"url": url, "error": f"{exc.__class__.__name__}: {exc}"})
            continue
        try:
            books.append(Book(**raw).model_dump(mode="json"))
        except ValidationError as exc:
            rejects.append({"url": url, "raw": raw, "problems": [f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in exc.errors()]})
    report = {
        "robots_txt": fetcher.robots_status,
        "user_agent": USER_AGENT,
        "delay_seconds": fetcher.delay,
        "catalogue_pages": pages,
        "book_links_found": len(links),
        "http_requests": fetcher.requests_made,
        "cache_hits": fetcher.cache_hits,
        "books_valid": len(books),
        "books_rejected": len(rejects),
        "pages_failed": len(failed),
        "failures": failed,
        "duration_seconds": round(time.monotonic() - started, 1),
    }
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, data in (("books", books), ("rejects", rejects), ("report", report)):
        (out / f"{name}.json").write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--pages", type=int, default=3)
    ap.add_argument("--delay", type=float, default=1.0, help="seconds between requests (min 0.5)")
    ap.add_argument("--extra-url", action="append", default=[], help="add a book URL, e.g. a broken one")
    ap.add_argument("--out", default="out")
    ap.add_argument("--cache", default="cache")
    args = ap.parse_args()
    report = run(PoliteFetcher(max(args.delay, 0.5), args.cache), args.pages, args.extra_url, args.out)
    print("\n".join(f"{k:>17}: {v}" for k, v in report.items() if k != "failures"))
    for f in report["failures"]:
        print(f"           failed: {f['url']} -> {f['error']}")
    return 0 if report["books_valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
