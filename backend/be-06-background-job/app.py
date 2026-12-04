"""BE-06 API: accept slow work, answer 202 at once, let a worker do it, let the client poll for the result."""
import os
from typing import Literal, Optional

from fastapi import FastAPI, Header, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

import jobs

app = FastAPI(title="Background Jobs API", version="1.0",
              description="POST a job, get 202 + a job id right away, poll GET /jobs/{id} until it is done.")
db = jobs.connect(os.getenv("JOBS_DB", "jobs.db"))


class JobIn(BaseModel):
    kind: Literal["word_report", "flaky"] = "word_report"
    payload: dict = Field(default_factory=dict, examples=[{"text": "the quick brown fox", "seconds": 3}])


def public(job: dict) -> dict:
    keys = ("id", "kind", "status", "attempts", "max_attempts", "result", "error", "created_at", "updated_at")
    return {k: job[k] for k in keys} | {"links": {"self": f"/jobs/{job['id']}"}}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/jobs", status_code=202, summary="Queue a job (returns immediately)")
def create_job(body: JobIn, response: Response, idempotency_key: Optional[str] = Header(None)):
    job, created = jobs.enqueue(db, body.kind, body.payload, idempotency_key)
    response.headers["Location"] = f"/jobs/{job['id']}"
    if not created:
        response.status_code = 200  # same key sent again: no second job
    return public(job)


@app.get("/jobs/{job_id}", summary="Job status and result")
def get_job(job_id: str):
    job = jobs.get(db, job_id)
    return public(job) if job else JSONResponse(status_code=404, content={"error": f"Job {job_id} not found"})


@app.get("/jobs", summary="Latest jobs")
def list_jobs(limit: int = 20):
    return [public(j) for j in jobs.recent(db, limit)]
