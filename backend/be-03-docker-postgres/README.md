# A3 — Containerize your stack (FlyRank Backend AI Engineering, BE-04)

The A2 Task API now runs on **Postgres in Docker**, and `docker compose up` starts the app and the database together.

```
docker compose up
  ├── db   postgres:16-alpine   data in the named volume "pgdata"
  └── app  FastAPI (this folder) → reads DATABASE_URL from .env → talks to db
```

## Run it

```bash
cd backend/be-03-docker-postgres
cp .env.example .env        # then change POSTGRES_PASSWORD (and the same password in DATABASE_URL)
docker compose up --build
```

- API: <http://localhost:8000/tasks>
- Swagger UI: <http://localhost:8000/docs>
- Stop: `Ctrl+C`, or `docker compose down`. Your data stays in the volume. `docker compose down -v` deletes it.

## What changed from A2 — honestly

| File | Change |
| --- | --- |
| `main.py` (routes, validation, status codes) | **None.** Byte-for-byte the same as `backend/be-02-sqlite-crud/main.py`. Check with `diff ../be-02-sqlite-crud/main.py main.py`. |
| `db.py` (storage layer) | Rewritten for Postgres with `psycopg`. Same function names, arguments and return values as the SQLite version, so `main.py` cannot tell the difference. |
| `schema.sql` | New. The one SQL file that creates the `tasks` table. `db.init_db()` runs it on every start, and `CREATE TABLE IF NOT EXISTS` makes that safe. It then seeds three example tasks only if the table is empty, as in A2. |
| `test_api.py` | Only the fixture changed: it points at a test Postgres and drops the table before each test. The five tests themselves are the A2 tests, unchanged. |
| `Dockerfile`, `docker-compose.yml`, `.env.example` | New. |

So "switch storage" really did change one file of the service. A2's layering paid off.

## Configuration (.env)

The connection string comes from `.env`, which is gitignored (`.gitignore` here and at the repo root). Only `.env.example` is committed:

```
POSTGRES_USER=tasks
POSTGRES_PASSWORD=change-me
POSTGRES_DB=tasks
DATABASE_URL=postgresql://tasks:change-me@db:5432/tasks
```

Inside compose the database host is the service name `db`. To run the app outside Docker against the compose database, change it to `localhost`. `db.py` loads `.env` with `python-dotenv`.

## Persistence — how I proved it

**1. On real Docker, in GitHub Actions.** The workflow [`.github/workflows/backend-a3-compose.yml`](../../.github/workflows/backend-a3-compose.yml) runs every step below on a clean Ubuntu runner and fails if the row is missing:

1. `cp .env.example .env` and `docker compose up -d --build --wait`: the whole stack starts with one command.
2. `POST /tasks` with `{"title": "I must survive restarts"}`.
3. `docker compose restart`: both the **app and the database containers** restart.
4. `GET /tasks`, then `grep` for the title. **PASS**
5. `docker compose down` (containers removed, volume kept), then `docker compose up` again.
6. `GET /tasks`, then `grep` for the title. **PASS**
7. The five API tests run against the compose database. **5 passed**

Passing run: [backend-a3-persistence #1](https://github.com/RamzanPUCIT/flyrank-ml-internship/actions/runs/46696227882). Open the steps "Task still there after restart" and "Task still there after containers were recreated" to see the JSON.

**2. Locally, without Docker.** Postgres 16 ran on port 5433. I created a task, stopped the app, restarted Postgres (`pg_ctl restart`), started the app again, and `GET /tasks` still returned it:

```json
[{"id":1,"title":"Buy milk","done":false},{"id":2,"title":"Read the SQLite docs","done":false},{"id":3,"title":"Push assignment 2 to GitHub","done":true},{"id":4,"title":"I survive restarts","done":false}]
```

## Tests

```bash
docker compose up -d db
TEST_DATABASE_URL=postgresql://tasks:change-me@localhost:5432/tasks pytest -q
```

The tests drop and recreate the `tasks` table, so point them only at a database you can throw away.

## Requirements checklist

- [x] Postgres runs in Docker with a volume (`pgdata`), and the whole stack starts with `docker compose up`
- [x] Connection string from `.env` (gitignored), with `.env.example` committed
- [x] A Postgres repository replaced the SQLite one, and the service and routes are unchanged (`main.py` identical to A2)
- [x] Persistence proven across an app + container restart (CI run linked above)


