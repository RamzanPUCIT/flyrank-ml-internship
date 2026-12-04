"""The worker: a separate process that claims jobs one by one and runs them.

Run it next to the API:  python worker.py   (stop with Ctrl+C; a half-done job is picked up again later)
"""
import argparse
import os
import random
import time

import jobs


def word_report(payload: dict) -> dict:
    """The slow job: pretend-heavy text analysis that would block a web request."""
    time.sleep(float(payload.get("seconds", 3)))
    words = payload.get("text", "").split()
    if not words:
        raise ValueError("text is empty")
    longest = max(words, key=len)
    return {"words": len(words), "unique": len({w.lower() for w in words}), "longest": longest}


def flaky(payload: dict) -> dict:
    """Fails on purpose until attempt N, to show retries with backoff."""
    if payload["_attempt"] < int(payload.get("succeed_on_attempt", 2)):
        raise RuntimeError(f"temporary failure on attempt {payload['_attempt']}")
    return {"ok": True, "attempt": payload["_attempt"]}


HANDLERS = {"word_report": word_report, "flaky": flaky}


def run_one(db) -> dict | None:
    job = jobs.claim(db)
    if job is None:
        return None
    try:
        result = HANDLERS[job["kind"]]({**job["payload"], "_attempt": job["attempts"]})
        jobs.succeed(db, job["id"], result)
    except Exception as exc:
        jobs.fail(db, job["id"], f"{exc.__class__.__name__}: {exc}")
    return jobs.get(db, job["id"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=os.getenv("JOBS_DB", "jobs.db"))
    ap.add_argument("--once", action="store_true", help="run ready jobs, then exit")
    args = ap.parse_args()
    db = jobs.connect(args.db)
    print(f"worker {os.getpid()} watching {args.db}")
    while True:
        job = run_one(db)
        if job:
            print(f"{job['id']} {job['kind']} attempt {job['attempts']} -> {job['status']} {job['error'] or ''}")
        elif args.once:
            return
        else:
            time.sleep(0.5 + random.random() * 0.5)  # idle poll with jitter


if __name__ == "__main__":
    main()
