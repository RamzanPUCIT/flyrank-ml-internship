"""A small sales database for a kiryana store (seeded, so every run gives the same numbers) and the report queries."""
import random
import sqlite3
from datetime import date, timedelta

PRODUCTS = [("Sugar 1kg", "Staples", 160), ("Atta 5kg", "Staples", 650), ("Basmati Rice 1kg", "Staples", 390),
            ("Cooking Oil 1L", "Staples", 560), ("Daal Chana 1kg", "Staples", 310), ("Tapal Tea 190g", "Beverages", 480),
            ("Milk 1L", "Dairy", 220), ("Eggs (dozen)", "Dairy", 360), ("Butter 100g", "Dairy", 230),
            ("Bread", "Bakery", 150), ("Biscuits", "Bakery", 60), ("Surf Excel 1kg", "Household", 720),
            ("Soap", "Household", 110), ("Cola 1.5L", "Beverages", 190)]


def connect(path="store.db", seed=True) -> sqlite3.Connection:
    db = sqlite3.connect(path, check_same_thread=False)
    db.executescript("""
      CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, category TEXT NOT NULL,
                                           price INTEGER NOT NULL CHECK (price > 0));
      CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id),
                                        qty INTEGER NOT NULL CHECK (qty > 0), sold_on TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS sales_day ON sales (sold_on);""")
    if seed and not db.execute("SELECT 1 FROM sales LIMIT 1").fetchone():
        rnd, today = random.Random(42), date(2026, 11, 30)
        db.executemany("INSERT INTO products (name, category, price) VALUES (?, ?, ?)", PRODUCTS)
        rows = [(rnd.randint(1, len(PRODUCTS)), rnd.choice([1, 1, 1, 2, 2, 3, 5]), (today - timedelta(days=d)).isoformat())
                for d in range(60) for _ in range(rnd.randint(25, 45))]
        db.executemany("INSERT INTO sales (product_id, qty, sold_on) VALUES (?, ?, ?)", rows)
        db.commit()
    return db


def report_data(db, start: str, end: str) -> dict:
    """All the numbers in the PDF come from these SQL aggregations, not from Python loops."""
    where = "FROM sales s JOIN products p ON p.id = s.product_id WHERE s.sold_on BETWEEN ? AND ?"
    q = lambda sql: db.execute(sql, (start, end)).fetchall()
    total = q(f"SELECT COALESCE(SUM(s.qty * p.price), 0), COUNT(*), COALESCE(SUM(s.qty), 0) {where}")[0]
    return {
        "start": start, "end": end,
        "revenue": total[0], "sales_lines": total[1], "units": total[2],
        "by_category": q(f"SELECT p.category, SUM(s.qty * p.price) AS rev, SUM(s.qty) {where} GROUP BY p.category ORDER BY rev DESC"),
        "top_products": q(f"SELECT p.name, SUM(s.qty) AS units, SUM(s.qty * p.price) AS rev {where} GROUP BY p.id ORDER BY rev DESC LIMIT 5"),
        "daily": q(f"SELECT s.sold_on, SUM(s.qty * p.price) {where} GROUP BY s.sold_on ORDER BY s.sold_on"),
    }
