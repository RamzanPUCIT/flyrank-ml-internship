# BE-06 — Your first background job

Some work is too slow for a web request. This API accepts the job, answers **202 Accepted** with a job id at once, and a separate **worker** process does the work. The client polls `GET /jobs/{id}` until the job is `succeeded` or `failed`.

## Run

```bash
cd backend/be-06-background-job
pip install -r requirements.txt
uvicorn app:app --reload        # terminal 1 → http://localhost:8000/docs
python worker.py                # terminal 2
pytest -q
```

```bash
curl -i -X POST localhost:8000/jobs -H "Content-Type: application/json" \
     -d '{"kind":"word_report","payload":{"text":"the quick brown fox","seconds":3}}'
# HTTP/1.1 202 Accepted   location: /jobs/3f2a9c1b7d4e   {"status":"queued", ...}
curl localhost:8000/jobs/3f2a9c1b7d4e
# {"status":"succeeded","attempts":1,"result":{"words":4,"unique":4,"longest":"quick"}, ...}
```

## Endpoints

| Method | Path | What it does |
|---|---|---|
| POST | `/jobs` | Queues a job and returns **202** plus a `Location` header. If the same `Idempotency-Key` header is sent again, it returns **200** with the first job, not a duplicate. |
| GET | `/jobs/{id}` | Status `queued → running → succeeded / failed`, attempts, result and error. Unknown id → 404. |
| GET | `/jobs` | Latest jobs |
| GET | `/health` | `{"status":"ok"}` |

## Why it is durable

- **Jobs live in SQLite** (`jobs.py`), not in memory. Restarting the API or the worker loses nothing.
- **Atomic claim:** `BEGIN IMMEDIATE`, so two workers never take the same job.
- **Retries with exponential backoff** (2 s, 4 s), at most 3 attempts. After that the job is marked `failed` with its last error. The `flaky` job kind demonstrates this.
- **Crash recovery:** a claimed job has a 30-second lease. If the worker dies, the lease runs out and another worker picks the job up again.
