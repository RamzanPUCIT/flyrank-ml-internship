"""API returns 202 at once; the worker runs jobs, retries with backoff, recovers after a crash."""
import importlib
import time

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def env(tmp_path, monkeypatch):
    monkeypatch.setenv("JOBS_DB", str(tmp_path / "jobs.db"))
    import app, jobs, worker
    importlib.reload(app)
    return TestClient(app.app), app.db, jobs, worker


def test_post_returns_202_then_worker_finishes(env):
    client, db, jobs, worker = env
    t = time.monotonic()
    r = client.post("/jobs", json={"kind": "word_report", "payload": {"text": "a b B c", "seconds": 0.3}})
    assert r.status_code == 202 and time.monotonic() - t < 0.25  # the request did not wait for the work
    job_id = r.json()["id"]
    assert r.headers["Location"] == f"/jobs/{job_id}" and r.json()["status"] == "queued"
    worker.run_one(db)
    done = client.get(f"/jobs/{job_id}").json()
    assert done["status"] == "succeeded" and done["result"] == {"words": 4, "unique": 3, "longest": "a"}


def test_retry_with_backoff_then_success(env):
    client, db, jobs, worker = env
    job_id = client.post("/jobs", json={"kind": "flaky", "payload": {"succeed_on_attempt": 2}}).json()["id"]
    first = worker.run_one(db)
    assert first["status"] == "queued" and "temporary failure" in first["error"]
    assert worker.run_one(db) is None  # backoff: not ready yet
    db.execute("UPDATE jobs SET run_at = 0 WHERE id = ?", (job_id,))
    assert worker.run_one(db)["status"] == "succeeded"


def test_gives_up_after_max_attempts(env):
    client, db, jobs, worker = env
    job_id = client.post("/jobs", json={"kind": "word_report", "payload": {"text": "", "seconds": 0}}).json()["id"]
    for _ in range(3):
        db.execute("UPDATE jobs SET run_at = 0 WHERE id = ?", (job_id,))
        worker.run_one(db)
    job = client.get(f"/jobs/{job_id}").json()
    assert job["status"] == "failed" and job["attempts"] == 3 and "text is empty" in job["error"]


def test_idempotency_key_prevents_duplicates(env):
    client, db, *_ = env
    body = {"kind": "word_report", "payload": {"text": "hi"}}
    a = client.post("/jobs", json=body, headers={"Idempotency-Key": "order-42"})
    b = client.post("/jobs", json=body, headers={"Idempotency-Key": "order-42"})
    assert (a.status_code, b.status_code) == (202, 200) and a.json()["id"] == b.json()["id"]
    assert len(client.get("/jobs").json()) == 1


def test_crashed_worker_job_is_picked_up_again(env):
    client, db, jobs, worker = env
    job_id = client.post("/jobs", json={"kind": "word_report", "payload": {"text": "x", "seconds": 0}}).json()["id"]
    jobs.claim(db)  # a worker takes the job ... and dies
    assert client.get(f"/jobs/{job_id}").json()["status"] == "running"
    assert jobs.claim(db) is None  # lease still valid
    assert jobs.claim(db, now=time.time() + jobs.LEASE_SECONDS + 1)["id"] == job_id  # lease expired


def test_unknown_job_404(env):
    client, *_ = env
    assert client.get("/jobs/nope").status_code == 404
