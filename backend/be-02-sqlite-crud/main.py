from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

import db


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()  # creates tasks.db + table on first start
    yield


app = FastAPI(title="Task API", version="2.0", lifespan=lifespan)


class TaskIn(BaseModel):
    title: str | None = None
    done: bool = False


@app.exception_handler(RequestValidationError)
async def invalid_body(request: Request, exc: RequestValidationError):
    # FastAPI answers 422 by default; the assignment contract says 400.
    return JSONResponse(status_code=400, content={"error": "Invalid request body"})


def bad_request(message: str) -> JSONResponse:
    return JSONResponse(status_code=400, content={"error": message})


@app.get("/")
def root():
    return {"name": "Task API", "version": "2.0", "endpoints": ["/tasks"]}


@app.get("/health")
def health():
    return {"status": "ok"}


def not_found() -> JSONResponse:
    return JSONResponse(status_code=404, content={"error": "Task not found"})


@app.get("/tasks")
def list_tasks():
    return db.list_tasks()


@app.get("/tasks/{task_id}")
def get_task(task_id: int):
    task = db.get_task(task_id)
    return task if task else not_found()


@app.post("/tasks", status_code=201)
def create_task(body: TaskIn):
    if body.title is None or not body.title.strip():
        return bad_request("title is required and must not be empty")
    return db.create_task(body.title.strip(), body.done)
