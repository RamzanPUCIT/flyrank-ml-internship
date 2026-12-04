"""Worker: builds report PDFs from the job queue. Stretch: --daily HH:MM also queues one report per day itself."""
import argparse
import os
import time
from datetime import date, datetime, timedelta
from pathlib import Path

import data
import jobs
import pdf

REPORTS = Path(os.getenv("REPORTS_DIR", "reports"))


def build_report(payload: dict) -> dict:
    end = date.fromisoformat(payload.get("end", "2026-11-30"))
    start = end - timedelta(days=int(payload.get("days", 30)) - 1)
    numbers = data.report_data(data.connect(os.getenv("STORE_DB", "store.db")), start.isoformat(), end.isoformat())
    REPORTS.mkdir(parents=True, exist_ok=True)
    path = REPORTS / f"sales_{start}_{end}_{payload['_job']}.pdf"
    pdf.render(numbers, str(path))
    # Store and link: the job result holds a small pointer, never the PDF bytes themselves.
    return {"file": path.name, "bytes": path.stat().st_size, "revenue": numbers["revenue"], "period": [str(start), str(end)]}


def run_one(db):
    job = jobs.claim(db)
    if job is None:
        return None
    try:
        jobs.succeed(db, job["id"], build_report({**job["payload"], "_job": job["id"]}))
    except Exception as exc:
        jobs.fail(db, job["id"], f"{exc.__class__.__name__}: {exc}")
    return jobs.get(db, job["id"])


def schedule_daily(db, at: str, now: datetime):
    """Queues today's report once the clock passes HH:MM. The idempotency key makes it once per day, even after restarts."""
    if now.strftime("%H:%M") >= at:
        return jobs.enqueue(db, "sales_report", {"days": 1, "end": now.date().isoformat()}, f"daily-{now.date()}")
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--daily", metavar="HH:MM", help="also queue a 1-day report every day at this time")
    args = ap.parse_args()
    db = jobs.connect(os.getenv("JOBS_DB", "jobs.db"))
    while True:
        if args.daily:
            schedule_daily(db, args.daily, datetime.now())
        job = run_one(db)
        if job:
            print(f"{job['id']} attempt {job['attempts']} -> {job['status']} {job['result'] or job['error']}")
        elif args.once:
            return
        else:
            time.sleep(1)


if __name__ == "__main__":
    main()
