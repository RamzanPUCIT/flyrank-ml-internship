"""Task API — FlyRank Backend AI Engineering, BE-01: an in-memory CRUD API (FastAPI)."""
from typing import Optional

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel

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


class TaskCreate(BaseModel):
    title: Optional[str] = None


@app.exception_handler(RequestValidationError)
async def bad_request(_, exc: RequestValidationError):
    # Malformed JSON, wrong types or a non-numeric id are the client's fault: 400, not FastAPI's default 422.
    first = exc.errors()[0]
    where = ".".join(str(p) for p in first.get("loc", []) if p != "body") or "body"
    return error(400, f"Invalid {where}: {first.get('msg', 'bad input')}")


def clean_title(value) -> Optional[str]:
    return value.strip() if isinstance(value, str) and value.strip() else None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    done: Optional[bool] = None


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


@app.post("/tasks", status_code=201)
def create_task(body: TaskCreate):
    title = clean_title(body.title)
    if not title:
        return error(400, "title is required and must not be empty")
    task = {"id": max((t["id"] for t in tasks), default=0) + 1, "title": title, "done": False}
    tasks.append(task)
    return task


@app.put("/tasks/{task_id}")
def update_task(task_id: int, body: TaskUpdate):
    task = find(task_id)
    if not task:
        return error(404, f"Task {task_id} not found")
    sent = body.model_dump(exclude_unset=True)
    if not sent or all(v is None for v in sent.values()):
        return error(400, "send title and/or done")
    if "title" in sent:
        title = clean_title(sent["title"])
        if not title:
            return error(400, "title must not be empty")
        task["title"] = title
    if sent.get("done") is not None:
        task["done"] = sent["done"]
    return task


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    task = find(task_id)
    if not task:
        return error(404, f"Task {task_id} not found")
    tasks.remove(task)
    return Response(status_code=204)
