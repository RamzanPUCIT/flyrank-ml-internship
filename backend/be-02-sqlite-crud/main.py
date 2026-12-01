from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import JSONResponse

import db


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()  # creates tasks.db + table on first start
    yield


app = FastAPI(title="Task API", version="2.0", lifespan=lifespan)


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
