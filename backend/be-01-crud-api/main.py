"""Task API — FlyRank Backend AI Engineering, BE-01: an in-memory CRUD API (FastAPI)."""
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel

app = FastAPI(
    title="Task API",
    version="1.0",
    description="A small to-do API: create, read, update and delete tasks. Data lives in memory only.",
)


# In-memory "database": gone when the server stops (see README, "The mortality experiment").
SEED = [
    {"id": 1, "title": "Learn FastAPI", "done": True},
    {"id": 2, "title": "Build a CRUD API", "done": False},
    {"id": 3, "title": "Push to GitHub", "done": False},
]
tasks = [dict(t) for t in SEED]

ERR = {"content": {"application/json": {"example": {"error": "Task 99 not found"}}}}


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


@app.get("/", summary="Describe the API")
def root():
    """Front door: what this API is and where its endpoints live."""
    return {"name": "Task API", "version": "1.0", "endpoints": ["/tasks"]}


@app.get("/health", summary="Health check")
def health():
    """Returns ok while the server is alive."""
    return {"status": "ok"}


@app.get("/tasks", summary="List tasks")
def list_tasks(
    done: Optional[bool] = Query(None, description="Only finished (true) or open (false) tasks"),
    search: Optional[str] = Query(None, description="Only tasks whose title contains this text"),
    limit: Optional[int] = Query(None, ge=1, description="Page size"),
    offset: int = Query(0, ge=0, description="How many tasks to skip"),
):
    """All tasks, optionally filtered, searched and paginated."""
    result = [t for t in tasks if done is None or t["done"] == done]
    if search:
        result = [t for t in result if search.lower() in t["title"].lower()]
    end = offset + limit if limit else None
    return result[offset:end]


@app.get("/tasks/{task_id}", summary="Get one task", responses={404: ERR})
def get_task(task_id: int):
    """One task by id, or 404 if no task has that id."""
    task = find(task_id)
    return task if task else error(404, f"Task {task_id} not found")


@app.post("/tasks", status_code=201, summary="Create a task", responses={400: ERR})
def create_task(body: TaskCreate):
    """Adds a task with the next free id and done = false. Missing or empty title → 400."""
    title = clean_title(body.title)
    if not title:
        return error(400, "title is required and must not be empty")
    task = {"id": max((t["id"] for t in tasks), default=0) + 1, "title": title, "done": False}
    tasks.append(task)
    return task


@app.put("/tasks/{task_id}", summary="Update a task", responses={400: ERR, 404: ERR})
def update_task(task_id: int, body: TaskUpdate):
    """Replaces title and/or done. Unknown id → 404, empty or invalid body → 400."""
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


@app.delete("/tasks/{task_id}", status_code=204, summary="Delete a task", responses={404: ERR})
def delete_task(task_id: int):
    """Removes the task and returns 204 with an empty body. Unknown id → 404."""
    task = find(task_id)
    if not task:
        return error(404, f"Task {task_id} not found")
    tasks.remove(task)
    return Response(status_code=204)


@app.get("/stats", summary="Task counts")
def stats():
    """Computed, not stored: how many tasks exist, are done and are open."""
    done = sum(t["done"] for t in tasks)
    return {"total": len(tasks), "done": done, "open": len(tasks) - done}


@app.post("/reset", summary="Restore the 3 example tasks")
def reset():
    """Handy for demos: throws away every change and restores the seed tasks."""
    tasks[:] = [dict(t) for t in SEED]
    return tasks
