"""SQLite storage layer for the Task API.

The API layer (main.py) never touches SQL directly: it calls the functions
in this module. Swapping SQLite for Postgres later means rewriting this file
only.
"""

import os
import sqlite3
from pathlib import Path

# tasks.db lives next to this file unless TASKS_DB points somewhere else
# (the tests use a temporary file so they never touch your real data).
DB_PATH = Path(os.environ.get("TASKS_DB", Path(__file__).parent / "tasks.db"))

SEED_TASKS = [
    ("Buy milk", False),
    ("Read the SQLite docs", False),
    ("Push assignment 2 to GitHub", True),
]


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # rows behave like dicts
    return conn


def init_db() -> None:
    """Create the table if it is missing and seed it only on the first run."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                id    INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT    NOT NULL,
                done  BOOLEAN NOT NULL DEFAULT 0
            )
            """
        )
        (count,) = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()
        if count == 0:
            conn.executemany(
                "INSERT INTO tasks (title, done) VALUES (?, ?)", SEED_TASKS
            )


def _row_to_task(row: sqlite3.Row) -> dict:
    return {"id": row["id"], "title": row["title"], "done": bool(row["done"])}


def list_tasks() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT id, title, done FROM tasks ORDER BY id").fetchall()
    return [_row_to_task(r) for r in rows]


def get_task(task_id: int) -> dict | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, title, done FROM tasks WHERE id = ?", (task_id,)
        ).fetchone()
    return _row_to_task(row) if row else None


def create_task(title: str, done: bool = False) -> dict:
    with get_connection() as conn:
        cur = conn.execute(
            "INSERT INTO tasks (title, done) VALUES (?, ?)", (title, done)
        )
        new_id = cur.lastrowid
    return get_task(new_id)


def update_task(task_id: int, title: str, done: bool | None) -> dict | None:
    current = get_task(task_id)
    if current is None:
        return None
    new_done = current["done"] if done is None else done
    with get_connection() as conn:
        conn.execute(
            "UPDATE tasks SET title = ?, done = ? WHERE id = ?",
            (title, new_done, task_id),
        )
    return get_task(task_id)


def delete_task(task_id: int) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return cur.rowcount > 0
