"""A small, durable job queue on SQLite: enqueue, claim, retry with backoff, recover after a crash.

Jobs live in a table, not in memory, so a restart of the API or the worker loses nothing.
A worker "claims" a job with a lease; if it dies mid-job, the lease runs out and the job is queued again.
"""
import json
import sqlite3
import time
import uuid

MAX_ATTEMPTS = 3
LEASE_SECONDS = 30

SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','running','succeeded','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL,
  run_at REAL NOT NULL,
  lease_until REAL,
  result TEXT,
  error TEXT,
  idempotency_key TEXT UNIQUE,
  created_at REAL NOT NULL,
  updated_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_ready ON jobs (status, run_at);
"""


def connect(path: str) -> sqlite3.Connection:
    db = sqlite3.connect(path, isolation_level=None, check_same_thread=False, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript(SCHEMA)
    return db


def as_dict(row) -> dict | None:
    if row is None:
        return None
    d = dict(row)
    d["payload"] = json.loads(d["payload"])
    d["result"] = json.loads(d["result"]) if d["result"] else None
    return d


def enqueue(db, kind: str, payload: dict, idempotency_key: str | None = None, max_attempts=MAX_ATTEMPTS):
    """Returns (job, created). The same idempotency key always returns the first job."""
    if idempotency_key:
        old = db.execute("SELECT * FROM jobs WHERE idempotency_key = ?", (idempotency_key,)).fetchone()
        if old:
            return as_dict(old), False
    now = time.time()
    job_id = uuid.uuid4().hex[:12]
    db.execute(
        "INSERT INTO jobs (id, kind, payload, status, max_attempts, run_at, idempotency_key, created_at, updated_at)"
        " VALUES (?, ?, ?, 'queued', ?, ?, ?, ?, ?)",
        (job_id, kind, json.dumps(payload), max_attempts, now, idempotency_key, now, now),
    )
    return get(db, job_id), True


def get(db, job_id: str):
    return as_dict(db.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone())


def recent(db, limit=20):
    return [as_dict(r) for r in db.execute("SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?", (limit,))]


def claim(db, now=None):
    """Atomically takes the oldest ready job (or one whose worker died) and leases it."""
    now = now or time.time()
    db.execute("BEGIN IMMEDIATE")
    try:
        row = db.execute(
            "SELECT id FROM jobs WHERE (status = 'queued' AND run_at <= ?) OR (status = 'running' AND lease_until < ?)"
            " ORDER BY run_at LIMIT 1", (now, now)).fetchone()
        if row is None:
            db.execute("COMMIT")
            return None
        db.execute("UPDATE jobs SET status='running', attempts=attempts+1, lease_until=?, updated_at=? WHERE id=?",
                   (now + LEASE_SECONDS, now, row["id"]))
        db.execute("COMMIT")
    except Exception:
        db.execute("ROLLBACK")
        raise
    return get(db, row["id"])


def succeed(db, job_id: str, result: dict):
    db.execute("UPDATE jobs SET status='succeeded', result=?, error=NULL, lease_until=NULL, updated_at=? WHERE id=?",
               (json.dumps(result), time.time(), job_id))


def fail(db, job_id: str, error: str, now=None):
    """Retries with exponential backoff (2s, 4s, ...) until max_attempts, then marks it failed for good."""
    now = now or time.time()
    job = get(db, job_id)
    if job["attempts"] < job["max_attempts"]:
        db.execute("UPDATE jobs SET status='queued', error=?, run_at=?, lease_until=NULL, updated_at=? WHERE id=?",
                   (error, now + 2 ** job["attempts"], now, job_id))
    else:
        db.execute("UPDATE jobs SET status='failed', error=?, lease_until=NULL, updated_at=? WHERE id=?",
                   (error, now, job_id))
