# Stage 4 — exploring the database with plain SQL

The five queries from the assignment, run directly against `tasks.db` while the API server was running. After each change the API was called to confirm it reads the same data — no restart needed.

### `SELECT * FROM tasks;`
```
(1, 'Buy milk', 0)
(2, 'Read the SQLite docs', 0)
(3, 'Push assignment 2 to GitHub', 1)
(4, 'Water the plants', 0)
```
### `SELECT * FROM tasks WHERE done = 1;`
```
(3, 'Push assignment 2 to GitHub', 1)
```
### `SELECT COUNT(*) FROM tasks;`
```
(4,)
```
### `UPDATE tasks SET done = 1;`
```
4 row(s) changed
```
API check — `GET /tasks` right after:
```json
[{"id": 1, "title": "Buy milk", "done": true}, {"id": 2, "title": "Read the SQLite docs", "done": true}, {"id": 3, "title": "Push assignment 2 to GitHub", "done": true}, {"id": 4, "title": "Water the plants", "done": true}]
```
### `DELETE FROM tasks WHERE done = 1;`
```
4 row(s) changed
```
API check — `GET /tasks` right after:
```json
[]
```

## What this showed

- The API has no copy of the data: it reads `tasks.db` on every request, so a change made outside the API shows up instantly.
- `done` is stored as `0`/`1` in SQLite; the API turns it back into `false`/`true`.
- After the last query the table is empty. On the next start the app sees an empty table and inserts the three example tasks again — that is the "seed only when empty" rule from Stage 0.
