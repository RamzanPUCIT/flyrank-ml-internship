"""Fast tests with a fake Supabase, so they run anywhere without a network.

The real end-to-end check against Supabase Auth runs in GitHub Actions
(.github/workflows/backend-be03-auth.yml, using `supabase start`).
Run with:  pytest -q
"""

from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from supabase_auth.errors import AuthApiError

import main


class FakeAdmin:
    def __init__(self, auth):
        self.auth = auth

    def sign_out(self, jwt, scope="global"):
        self.auth.tokens.pop(jwt, None)


class FakeAuth:
    """Just enough of supabase.auth for these routes."""

    def __init__(self):
        self.passwords, self.users, self.tokens = {}, {}, {}
        self.admin = FakeAdmin(self)

    def sign_up(self, creds):
        email = creds["email"]
        if email in self.users:
            raise AuthApiError("User already registered", 422, "user_already_exists")
        now = datetime.now(timezone.utc)
        self.users[email] = SimpleNamespace(
            id=f"id-{len(self.users) + 1}", email=email, created_at=now, last_sign_in_at=None
        )
        self.passwords[email] = creds["password"]
        return SimpleNamespace(user=self.users[email])

    def sign_in_with_password(self, creds):
        if self.passwords.get(creds["email"]) != creds["password"]:
            raise AuthApiError("Invalid login credentials", 400, "invalid_credentials")
        token = f"token-{creds['email']}"
        self.tokens[token] = creds["email"]
        session = SimpleNamespace(access_token=token, refresh_token="refresh", expires_in=3600)
        return SimpleNamespace(session=session, user=self.users[creds["email"]])

    def get_user(self, jwt):
        if jwt not in self.tokens:
            raise AuthApiError("invalid JWT", 403, "bad_jwt")
        return SimpleNamespace(user=self.users[self.tokens[jwt]])


@pytest.fixture
def client(monkeypatch):
    fake = SimpleNamespace(auth=FakeAuth())
    monkeypatch.setattr(main, "SUPABASE_URL", "http://127.0.0.1:9")
    monkeypatch.setattr(main, "SUPABASE_KEY", "eyJhbGciOiJIUzI1NiJ9.e30.test")
    main.app.dependency_overrides[main.get_supabase] = lambda: fake
    with TestClient(main.app) as c:
        yield c
    main.app.dependency_overrides.clear()


CREDS = {"email": "test@example.com", "password": "password123"}


def login(client):
    client.post("/auth/signup", json=CREDS)
    return client.post("/auth/login", json=CREDS).json()["access_token"]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_signup(client):
    r = client.post("/auth/signup", json=CREDS)
    assert r.status_code == 201
    assert r.json()["user"]["email"] == "test@example.com"
    assert client.post("/auth/signup", json=CREDS).status_code == 400  # already registered
    for bad in ({}, {"email": "a@b.c"}, {"password": "x"}, {"email": " ", "password": "x"}):
        r = client.post("/auth/signup", json=bad)
        assert r.status_code == 400 and "error" in r.json()


def test_login(client):
    client.post("/auth/signup", json=CREDS)
    r = client.post("/auth/login", json=CREDS)
    assert r.status_code == 200
    assert r.json()["access_token"] and r.json()["refresh_token"]
    r = client.post("/auth/login", json={**CREDS, "password": "wrong"})
    assert r.status_code == 401
    assert r.json() == {"error": "Invalid login credentials"}
    assert client.post("/auth/login", json={"email": "test@example.com"}).status_code == 400


def test_public_needs_no_token(client):
    r = client.get("/public/info")
    assert r.status_code == 200
    assert r.json() == {"message": "Welcome stranger! This info is public."}


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer "}, {"Authorization": "Basic abc"}])
def test_protected_without_token(client, headers):
    r = client.get("/protected/profile", headers=headers)
    assert r.status_code == 401
    assert r.json() == {"error": "Access token required"}


def test_protected_with_valid_and_tampered_token(client):
    token = login(client)
    r = client.get("/protected/profile", headers=bearer(token))
    assert r.status_code == 200
    assert r.json()["email"] == "test@example.com"
    assert client.get("/protected/dashboard", headers=bearer(token)).status_code == 200
    r = client.get("/protected/profile", headers=bearer(token + "x"))
    assert r.status_code == 401
    assert r.json() == {"error": "Invalid or expired token"}
    assert client.get("/protected/dashboard", headers=bearer(token + "x")).status_code == 401


def test_logout(client):
    token = login(client)
    assert client.post("/auth/logout").status_code == 401  # logout is protected too
    assert client.post("/auth/logout", headers=bearer(token)).status_code == 204
    assert client.get("/protected/profile", headers=bearer(token)).status_code == 401


def test_swagger_marks_protected_routes(client):
    spec = client.get("/openapi.json").json()
    assert spec["components"]["securitySchemes"]["HTTPBearer"]["scheme"] == "bearer"
    for path, method in [("/protected/profile", "get"), ("/protected/dashboard", "get"), ("/auth/logout", "post")]:
        assert spec["paths"][path][method]["security"] == [{"HTTPBearer": []}]
    assert "security" not in spec["paths"]["/public/info"]["get"]
    assert client.get("/docs").status_code == 200
