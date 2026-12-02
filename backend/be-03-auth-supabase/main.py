import logging
import os
from contextlib import asynccontextmanager

import httpx
from dotenv import load_dotenv
from dataclasses import dataclass

from fastapi import Depends, FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from supabase_auth.errors import AuthError
from supabase import Client, create_client

load_dotenv()
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

log = logging.getLogger("uvicorn.error")


def get_supabase() -> Client:
    """A fresh client per request, so one user's session never leaks into another's."""
    return create_client(SUPABASE_URL, SUPABASE_KEY)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise RuntimeError("Set SUPABASE_URL and SUPABASE_KEY in .env (see .env.example)")
    get_supabase()  # fails fast on a malformed URL or key
    try:
        r = httpx.get(f"{SUPABASE_URL}/auth/v1/health", headers={"apikey": SUPABASE_KEY}, timeout=5)
        r.raise_for_status()
        log.info("Server running and connected to Supabase")
    except httpx.HTTPError as exc:
        log.warning("Server running, but Supabase is not reachable yet: %s", exc)
    yield


app = FastAPI(
    title="Auth API",
    version="1.0",
    lifespan=lifespan,
    swagger_ui_parameters={"persistAuthorization": True},  # keep the token after a page reload
)


@app.get("/")
def root():
    return {"name": "Auth API", "version": "1.0"}


class ApiError(Exception):
    """Raise anywhere to answer with {"error": message} and a status code."""

    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message


@app.exception_handler(ApiError)
async def api_error(request: Request, exc: ApiError):
    return JSONResponse(status_code=exc.status_code, content={"error": exc.message})


@app.exception_handler(RequestValidationError)
async def invalid_body(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"error": "Invalid request body"})


class Credentials(BaseModel):
    email: str | None = None
    password: str | None = None

    def require_both(self) -> None:
        if not (self.email or "").strip() or not self.password:
            raise ApiError(400, "email and password are required")


def user_to_dict(user) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "last_sign_in_at": user.last_sign_in_at.isoformat() if user.last_sign_in_at else None,
    }


@app.post("/auth/signup", status_code=201, tags=["auth"])
def signup(body: Credentials, supabase: Client = Depends(get_supabase)):
    body.require_both()
    try:
        res = supabase.auth.sign_up({"email": body.email.strip(), "password": body.password})
    except AuthError as exc:  # e.g. weak password, email already registered
        raise ApiError(400, exc.message)
    return {"user": user_to_dict(res.user)}


@app.post("/auth/login", tags=["auth"])
def login(body: Credentials, supabase: Client = Depends(get_supabase)):
    body.require_both()
    try:
        res = supabase.auth.sign_in_with_password(
            {"email": body.email.strip(), "password": body.password}
        )
    except AuthError:
        raise ApiError(401, "Invalid login credentials")
    s = res.session
    return {
        "access_token": s.access_token,
        "refresh_token": s.refresh_token,
        "token_type": "bearer",
        "expires_in": s.expires_in,
        "user": user_to_dict(res.user),
    }


@app.get("/public/info", tags=["public"])
def public_info():
    return {"message": "Welcome stranger! This info is public."}


# HTTPBearer reads "Authorization: Bearer <token>" and also tells Swagger UI
# that these routes are locked (the padlock + the "Authorize" button).
# auto_error=False lets us answer with our own 401 message instead of FastAPI's 403.
bearer_scheme = HTTPBearer(auto_error=False, description="Paste the access_token from POST /auth/login")


def bearer_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)) -> str:
    """The token from 'Authorization: Bearer <token>', or a 401."""
    if credentials is None or not credentials.credentials.strip():
        raise ApiError(401, "Access token required")
    return credentials.credentials.strip()


def verify_token(token: str, supabase: Client):
    """Ask Supabase whether the token is genuine and still valid."""
    try:
        res = supabase.auth.get_user(token)
    except AuthError:  # expired, tampered with, signed by someone else, logged out
        raise ApiError(401, "Invalid or expired token")
    if res is None or res.user is None:
        raise ApiError(401, "Invalid or expired token")
    return res.user


@dataclass
class CurrentUser:
    user: object
    token: str


def current_user(
    token: str = Depends(bearer_token), supabase: Client = Depends(get_supabase)
) -> CurrentUser:
    """Reusable guard (a FastAPI dependency): any route that depends on it
    only runs after the bearer token has been verified with Supabase."""
    return CurrentUser(user=verify_token(token, supabase), token=token)


@app.get("/protected/profile", tags=["protected"])
def profile(me: CurrentUser = Depends(current_user)):
    return user_to_dict(me.user)


@app.get("/protected/dashboard", tags=["protected"])
def dashboard(me: CurrentUser = Depends(current_user)):
    return {"message": f"Welcome to your dashboard, {me.user.email}!"}


@app.post("/auth/logout", status_code=204, tags=["auth"])
def logout(me: CurrentUser = Depends(current_user), supabase: Client = Depends(get_supabase)):
    try:
        # Revokes this user's sessions on Supabase, so the refresh token stops working
        # and the access token is rejected by get_user from now on.
        supabase.auth.admin.sign_out(me.token)
    except AuthError:
        raise ApiError(401, "Invalid or expired token")
    return Response(status_code=204)
