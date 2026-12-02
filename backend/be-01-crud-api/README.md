# Task API — BE-01: Build your first CRUD API

FlyRank Backend AI Engineering, Week 2. A small to-do API made with **FastAPI**. You can create, read, update and delete tasks. Tasks live in an in-memory list, with no database and no files. Swagger UI is at `/docs`.

## Run it (Python 3.10+)

```bash
cd backend/be-01-crud-api
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open http://localhost:8000/docs. Run the tests with `pytest -q`. CI runs them on every push.

## Endpoints

| Method | Path | What it does | Success | Errors |
|---|---|---|---|---|
| GET | `/` | Describes the API | 200 | — |
| GET | `/health` | Health check, `{"status": "ok"}` | 200 | — |
| GET | `/tasks` | Lists tasks. Optional: `?done=`, `?search=`, `?limit=&offset=` | 200 | 400 bad query |
| GET | `/tasks/{id}` | Returns one task | 200 | 404 unknown id |
| POST | `/tasks` | Creates a task from `{"title": "..."}`, with `done` set to false | 201 | 400 missing or empty title |
| PUT | `/tasks/{id}` | Replaces `title` and/or `done` | 200 | 400 empty or invalid body, 404 |
| DELETE | `/tasks/{id}` | Removes the task and returns an empty body | 204 | 404 |
| GET | `/stats` | `{"total", "done", "open"}` | 200 | — |
| POST | `/reset` | Restores the 3 example tasks | 200 | — |

Every error is JSON, for example `{"error": "Task 99 not found"}`. A broken body, a wrong type or a non-numeric id returns **400** (FastAPI's default would be 422).

## curl -i

```
$ curl -i -X POST http://localhost:8000/tasks -H "Content-Type: application/json" -d '{"title":"Buy milk"}'
HTTP/1.1 201 Created
content-type: application/json

{"id":4,"title":"Buy milk","done":false}

$ curl -i http://localhost:8000/tasks/99
HTTP/1.1 404 Not Found
content-type: application/json

{"error":"Task 99 not found"}
```

## Swagger UI

![Swagger UI listing every endpoint](docs/swagger.png)

"Try it out" on `POST /tasks`, which returns 201:

![Try it out on POST /tasks](docs/swagger-try-it-out.png)

## Extras

- **Filtering and search:** `GET /tasks?done=true`, `GET /tasks?search=milk`
- **Pagination:** `GET /tasks?limit=2&offset=2`. Real APIs never return "everything", because a list can grow to millions of rows. One response would then be slow, heavy and costly for the server and the client.
- **Stats:** `GET /stats`. The server computes these numbers on each request and does not store them.
- **Seed and reset:** `POST /reset`

**The mortality experiment.** I created two tasks, so 5 tasks existed, then restarted the server. `GET /tasks` showed only the 3 example tasks again. The list lives in the program's memory, so it is rebuilt from the seed every time the process starts. Anything stored only in a variable dies with the process. That is why Week 3 adds a database.
