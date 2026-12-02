"""Checks every BE-01 requirement: full CRUD, status codes, validation and the extras."""
import pytest
from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def fresh_data():
    client.post("/reset")


def test_root_and_health():
    assert client.get("/").json() == {"name": "Task API", "version": "1.0", "endpoints": ["/tasks"]}
    assert client.get("/health").json() == {"status": "ok"}


def test_read():
    assert len(client.get("/tasks").json()) == 3
    assert client.get("/tasks/1").json()["title"] == "Learn FastAPI"
    r = client.get("/tasks/99")
    assert r.status_code == 404 and r.json() == {"error": "Task 99 not found"}


def test_create_and_validation():
    r = client.post("/tasks", json={"title": "Buy milk"})
    assert r.status_code == 201 and r.json() == {"id": 4, "title": "Buy milk", "done": False}
    assert len(client.get("/tasks").json()) == 4
    for bad in ({}, {"title": ""}, {"title": "   "}, {"title": 5}):
        r = client.post("/tasks", json=bad)
        assert r.status_code == 400 and "error" in r.json()
    r = client.post("/tasks", content="not json", headers={"Content-Type": "application/json"})
    assert r.status_code == 400


def test_update_and_delete():
    assert client.put("/tasks/2", json={"done": True}).json() == {"id": 2, "title": "Build a CRUD API", "done": True}
    assert client.put("/tasks/2", json={"title": "Ship it"}).json()["title"] == "Ship it"
    assert client.put("/tasks/2", json={}).status_code == 400
    assert client.put("/tasks/2", json={"title": ""}).status_code == 400
    assert client.put("/tasks/99", json={"done": True}).status_code == 404
    r = client.delete("/tasks/2")
    assert r.status_code == 204 and r.content == b""
    assert client.delete("/tasks/2").status_code == 404
    assert [t["id"] for t in client.get("/tasks").json()] == [1, 3]


def test_bad_id_is_400():
    assert client.get("/tasks/abc").status_code == 400


def test_extras():
    assert client.get("/tasks", params={"done": True}).json() == [{"id": 1, "title": "Learn FastAPI", "done": True}]
    assert [t["id"] for t in client.get("/tasks", params={"search": "github"}).json()] == [3]
    assert [t["id"] for t in client.get("/tasks", params={"limit": 2, "offset": 1}).json()] == [2, 3]
    assert client.get("/stats").json() == {"total": 3, "done": 1, "open": 2}


def test_docs_list_every_endpoint():
    paths = client.get("/openapi.json").json()["paths"]
    assert {"/", "/health", "/tasks", "/tasks/{task_id}", "/stats", "/reset"} <= set(paths)
    assert set(paths["/tasks/{task_id}"]) == {"get", "put", "delete"}
