# A2 — Task API on SQLite (FlyRank Backend AI Engineering, BE-02)

The same Task API contract as Assignment 1 — same URLs, same request bodies, same responses — but the tasks now live in a **SQLite** database instead of a Python list, so they survive a server restart.

```
Client -> FastAPI (main.py) -> storage layer (db.py) -> tasks.db
```

`main.py` only knows about HTTP: routes, validation, status codes. `db.py` is the only file that speaks SQL. Moving to Postgres later means rewriting `db.py` and nothing else.

## Run it

```bash
cd backend/be-02-sqlite-crud
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open <http://127.0.0.1:8000/docs> for Swagger UI. On the first start the app creates `tasks.db`, creates the `tasks` table and inserts three example tasks. On later starts it finds the table already filled and inserts nothing.

Run the tests (each one uses its own temporary database):

```bash
pytest -q
```

## Endpoints

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| GET | `/` | 200 — API name, version, endpoints | |
| GET | `/health` | 200 — `{"status": "ok"}` | |
| GET | `/tasks` | 200 — every task | |
| GET | `/tasks/{id}` | 200 — one task | 404 `{"error": "Task not found"}` |
| POST | `/tasks` | 201 — the created task | 400 missing / empty `title` or invalid JSON |
| PUT | `/tasks/{id}` | 200 — the updated task | 400 missing / empty `title`, 404 unknown id |
| DELETE | `/tasks/{id}` | 204 — no body | 404 unknown id |

Request body for POST / PUT: `{"title": "Buy milk", "done": false}`. `done` is optional. On PUT, leaving it out keeps its current value.

Example:

```
$ curl -i http://127.0.0.1:8000/tasks
HTTP/1.1 200 OK
content-type: application/json

[{"id":1,"title":"Buy milk","done":true},{"id":2,"title":"Read the SQLite docs","done":false},{"id":3,"title":"Push assignment 2 to GitHub","done":true},{"id":4,"title":"Water the plants","done":false}]
```

## Why SQLite

- No server to install or run. The whole database is one file, and Python ships with the `sqlite3` module.
- It is real SQL, so the queries carry over almost unchanged to Postgres or MySQL later.
- It suits a single-user, local project like this one well.

## Where the database file is stored

`tasks.db` is created next to `main.py` (`backend/be-02-sqlite-crud/tasks.db`). Set the `TASKS_DB` environment variable to put it somewhere else. The file is in `.gitignore`, so every clone starts with a fresh database and the three example tasks.

Table schema:

```sql
CREATE TABLE IF NOT EXISTS tasks (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT    NOT NULL,
    done  BOOLEAN NOT NULL DEFAULT 0
);
```

## Database viewer

`tasks.db` opened in a SQLite viewer ([Datasette](https://datasette.io/); DB Browser for SQLite shows the same thing), running this query:

```sql
SELECT * FROM tasks WHERE done = 1;
```

![SQL query in the database viewer](docs/db-viewer-query.png)

![tasks table in the database viewer](docs/db-viewer-table.png)

The full Stage 4 session — five SQL queries run by hand and the API reflecting each change instantly — is in [docs/sql-session.md](docs/sql-session.md).

## Requirements checklist

- [x] Same CRUD endpoints as Assignment 1
- [x] Tasks stored in SQLite instead of memory
- [x] Data survives server restarts (`test_data_survives_restart`)
- [x] Database file and `tasks` table created automatically if missing
- [x] Three example tasks inserted only on the first run (`test_seeds_three_tasks_only_once`)
- [x] Every CRUD operation is a SQL query (`db.py`)
- [x] Unknown ids return 404, invalid requests return 400
- [x] README with database screenshot


