from contextlib import asynccontextmanager

from fastapi import FastAPI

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
