import logging
import os
from contextlib import asynccontextmanager

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI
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


app = FastAPI(title="Auth API", version="1.0", lifespan=lifespan)


@app.get("/")
def root():
    return {"name": "Auth API", "version": "1.0"}
