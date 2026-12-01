"""End-to-end checks, now against Postgres.

Run with a Postgres you can throw away, for example the compose database:
    TEST_DATABASE_URL=postgresql://tasks:change-me@localhost:5432/tasks pytest -q
Every test starts from an empty tasks table. Do not point this at real data.
"""

import os

import psycopg
import pytest
from fastapi.testclient import TestClient

import db
import main

TEST_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://tasks:tasks@localhost:5432/tasks"
)


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(db, "DATABASE_URL", TEST_URL)
    with psycopg.connect(TEST_URL) as conn:
        conn.execute("DROP TABLE IF EXISTS tasks")
    with TestClient(main.app) as c:  # "with" runs the startup code
        yield c


def test_seeds_three_tasks_only_once(client):
    assert len(client.get("/tasks").json()) == 3
    db.init_db()  # a second start must not seed again
    db.init_db()
    assert len(client.get("/tasks").json()) == 3


def test_read_one_and_unknown_id(client):
    assert client.get("/tasks/1").json()["id"] == 1
    r = client.get("/tasks/999")
    assert r.status_code == 404
    assert r.json() == {"error": "Task not found"}


def test_create_and_validation(client):
    r = client.post("/tasks", json={"title": "New task"})
    assert r.status_code == 201
    assert r.json() == {"id": 4, "title": "New task", "done": False}
    for bad in ({}, {"title": ""}, {"title": "   "}):
        r = client.post("/tasks", json=bad)
        assert r.status_code == 400
        assert "error" in r.json()


def test_data_survives_restart(client):
    client.post("/tasks", json={"title": "Persist me"})
    with TestClient(main.app) as restarted:  # startup runs again
        titles = [t["title"] for t in restarted.get("/tasks").json()]
    assert "Persist me" in titles


def test_update_and_delete(client):
    r = client.put("/tasks/1", json={"title": "Buy oat milk", "done": True})
    assert r.status_code == 200
    assert r.json() == {"id": 1, "title": "Buy oat milk", "done": True}
    assert client.put("/tasks/1", json={"title": ""}).status_code == 400
    assert client.put("/tasks/999", json={"title": "x"}).status_code == 404
    assert client.delete("/tasks/1").status_code == 204
    assert client.get("/tasks/1").status_code == 404
    assert client.delete("/tasks/1").status_code == 404
