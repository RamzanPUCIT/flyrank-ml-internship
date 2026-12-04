"""End to end: 202 -> worker -> PDF on disk -> download; SQL numbers; once-a-day schedule."""
import importlib
from datetime import datetime

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def env(tmp_path, monkeypatch):
    for k, v in {"JOBS_DB": "jobs.db", "STORE_DB": "store.db", "REPORTS_DIR": "reports"}.items():
        monkeypatch.setenv(k, str(tmp_path / v))
    import app, data, jobs, worker
    importlib.reload(worker)
    importlib.reload(app)
    return TestClient(app.app), app.db, jobs, worker, data


def test_report_flow(env):
    client, db, jobs, worker, data = env
    r = client.post("/reports", json={"days": 30})
    assert r.status_code == 202 and r.json()["status"] == "queued"
    rid = r.json()["id"]
    assert client.get(f"/reports/{rid}/file").status_code == 409  # not ready yet
    worker.run_one(db)
    job = client.get(f"/reports/{rid}").json()
    assert job["status"] == "succeeded" and job["links"]["file"] == f"/reports/{rid}/file"
    assert job["report"]["period"] == ["2026-11-01", "2026-11-30"] and job["report"]["bytes"] > 1000
    f = client.get(f"/reports/{rid}/file")
    assert f.status_code == 200 and f.headers["content-type"] == "application/pdf" and f.content[:4] == b"%PDF"


def test_sql_numbers_add_up(env):
    *_, data = env
    import os
    d = data.report_data(data.connect(os.environ["STORE_DB"]), "2026-11-01", "2026-11-30")
    assert d["revenue"] == sum(r[1] for r in d["by_category"]) == sum(v for _, v in d["daily"])
    assert len(d["daily"]) == 30 and len(d["top_products"]) == 5


def test_daily_schedule_runs_once_per_day(env):
    client, db, jobs, worker, _ = env
    assert worker.schedule_daily(db, "07:00", datetime(2026, 12, 1, 6, 59)) is None
    first = worker.schedule_daily(db, "07:00", datetime(2026, 12, 1, 7, 0))
    again = worker.schedule_daily(db, "07:00", datetime(2026, 12, 1, 9, 0))
    assert first[1] is True and again[1] is False and first[0]["id"] == again[0]["id"]


def test_validation_and_404(env):
    client, *_ = env
    assert client.post("/reports", json={"days": 0}).status_code == 422
    assert client.get("/reports/nope").status_code == 404
