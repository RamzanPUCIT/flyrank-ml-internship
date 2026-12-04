"""Offline tests with a fake model: valid answers pass, invalid ones are retried once, then 502."""
import json

import pytest
from fastapi.testclient import TestClient

import app

GOOD = {"label": "order", "items": ["sugar"], "urgent": False, "confidence": 0.9, "reason": "wants sugar sent"}


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test")
    monkeypatch.setenv("LLM_MODEL", "fake-model")
    return TestClient(app.app)


def fake(replies, seen):
    def ask(message, nudge=""):
        seen.append(nudge)
        return replies.pop(0)
    return ask


def test_valid_answer(client, monkeypatch):
    seen = []
    monkeypatch.setattr(app, "ask_llm", fake([json.dumps(GOOD)], seen))
    r = client.post("/triage", json={"message": "2 kg cheeni bhej dein"})
    assert r.status_code == 200 and r.json()["label"] == "order" and r.json()["llm_calls"] == 1


def test_invalid_then_valid_retries_once_with_feedback(client, monkeypatch):
    seen = []
    monkeypatch.setattr(app, "ask_llm", fake(['{"label": "shopping"}', json.dumps(GOOD)], seen))
    r = client.post("/triage", json={"message": "cheeni"})
    assert r.status_code == 200 and r.json()["llm_calls"] == 2 and "rejected" in seen[1]


def test_twice_invalid_is_502_not_a_guess(client, monkeypatch):
    monkeypatch.setattr(app, "ask_llm", fake(["not json", json.dumps({**GOOD, "confidence": 7})], []))
    r = client.post("/triage", json={"message": "cheeni"})
    assert r.status_code == 502 and "validation" in r.json()["error"]


def test_provider_down_is_503(client, monkeypatch):
    def boom(*a, **k):
        raise TimeoutError()
    monkeypatch.setattr(app, "ask_llm", boom)
    assert client.post("/triage", json={"message": "hi"}).status_code == 503


def test_empty_message_rejected(client):
    assert client.post("/triage", json={"message": ""}).status_code == 422


def test_rules_mode_without_key(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    r = TestClient(app.app).post("/triage", json={"message": "Kal wala doodh kharab nikla"})
    assert r.json() == {"source": "rules", "label": "complaint", "items": [], "urgent": True, "confidence": 0.5, "reason": "keyword rule"}
