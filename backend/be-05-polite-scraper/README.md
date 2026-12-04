# BE-05 — The polite scraper

Downloads 3 catalogue pages from the practice site [books.toscrape.com](https://books.toscrape.com/), visits all 60 book pages and turns messy HTML into clean, checked JSON. It never crashes on a broken page, and every run ends with an honest report.

## Run (Python 3.10+)

```bash
cd backend/be-05-polite-scraper
pip install -r requirements.txt
python scraper.py                      # → out/books.json, out/rejects.json, out/report.json
python scraper.py --extra-url https://books.toscrape.com/catalogue/missing_999/index.html   # prove it survives a broken page
pytest -q                              # offline tests, no network
```

## How it stays polite

| Habit | How |
|---|---|
| Check the rules first | Reads `robots.txt` before any page. If robots.txt can't be reached, scraping is blocked. Every URL is checked with `can_fetch`. |
| Say who you are | A real `User-Agent` with the project name and the repo link. |
| Go slowly | At least 1 second between requests (`--delay`, minimum 0.5 s). Retries only once on a 5xx or timeout, after waiting. |
| Don't ask twice | Raw HTML is cached in `cache/`, so a second run makes almost no requests. |

## Clean, checked data

Text becomes real values: `"Â£51.77"` → `51.77`, `"In stock (22 available)"` → `22`, `class="star-rating Three"` → `3`. Every record is checked against a Pydantic schema: positive price, rating 1–5, a 16-hex-digit UPC and a real URL. A record that fails goes to `rejects.json` with the reason. It is never saved half-valid.

```json
{"title": "A Light in the Attic", "price_gbp": 51.77, "in_stock": 22, "rating": 3,
 "upc": "a897fe39b1053632", "category": "Poetry", "url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html"}
```

## The run report

The report records robots.txt status, User-Agent, delay, links found, HTTP requests, cache hits, valid, rejected and failed counts (each failure with its reason) and the run time. CI runs the real scrape on every push, with one deliberately broken URL, and uploads `out/` as an artifact.
