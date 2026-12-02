"""Task API — FlyRank Backend AI Engineering, BE-01: an in-memory CRUD API (FastAPI)."""
from typing import Optional

from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI()


# In-memory "database": gone when the server stops (see README, "The mortality experiment").
SEED = [
    {"id": 1, "title": "Learn FastAPI", "done": True},
    {"id": 2, "title": "Build a CRUD API", "done": False},
    {"id": 3, "title": "Push to GitHub", "done": False},
]
tasks = [dict(t) for t in SEED]


def error(status: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": message})


def find(task_id: int) -> Optional[dict]:
    return next((t for t in tasks if t["id"] == task_id), None)


@app.get("/")
def root():
    return {"name": "Task API", "version": "1.0", "endpoints": ["/tasks"]}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/tasks")
def list_tasks():
    return tasks


@app.get("/tasks/{task_id}")
def get_task(task_id: int):
    task = find(task_id)
    return task if task else error(404, f"Task {task_id} not found")
