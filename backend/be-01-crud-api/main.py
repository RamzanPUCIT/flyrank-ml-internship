"""Task API — FlyRank Backend AI Engineering, BE-01: an in-memory CRUD API (FastAPI)."""
from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def root():
    return {"name": "Task API", "version": "1.0", "endpoints": ["/tasks"]}


@app.get("/health")
def health():
    return {"status": "ok"}
