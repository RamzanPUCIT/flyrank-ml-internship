# BE-08 — PDF report generator

The classic background job: query the data, render it into a PDF and generate it in the background. Reports are generated on demand, and also on a daily schedule (stretch goal). The data is two months of sales for a kiryana store (seeded SQLite, so the numbers repeat on every run).

![Sample report](docs/sample-report.png)

[Sample PDF](docs/sample-report.pdf)

## Run

```bash
cd backend/be-08-pdf-report
pip install -r requirements.txt
uvicorn app:app --reload          # terminal 1 → http://localhost:8000/docs
python worker.py                  # terminal 2   (add --daily 07:00 for the scheduled report)
pytest -q
```

```bash
curl -i -X POST localhost:8000/reports -H "Content-Type: application/json" -d '{"days":30}'   # 202 + Location: /reports/<id>
curl localhost:8000/reports/<id>          # queued → running → succeeded, with links.file
curl -o report.pdf localhost:8000/reports/<id>/file
```

## How it works

1. **SQL aggregation** (`data.py`): revenue, units, revenue by category, top 5 products and daily revenue all come from `SUM`/`GROUP BY` queries. A test checks that the category totals and daily totals add up to the headline revenue.
2. **Render** (`pdf.py`): fpdf2 builds a one-page A4 with headline figures, two tables and a daily revenue bar chart.
3. **Background job** (`jobs.py`, the BE-06 queue): `POST /reports` answers **202** at once. The worker builds the PDF with retries, a backoff and a lease, so it survives a crash.
4. **Store and link:** the PDF is saved to `reports/`, and the job result holds only a small pointer (`file`, `bytes`, `period`). It never holds the bytes. `GET /reports/{id}/file` serves the file. Asking for the file before the report is ready returns **409**.
5. **Schedule (stretch):** `worker.py --daily 07:00` queues a 1-day report every day. The idempotency key `daily-YYYY-MM-DD` makes it run once per day, even after a restart.
