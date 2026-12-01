"""Postgres storage layer for the Task API.

Same functions, same names, same return values as the SQLite version in A2
(backend/be-02-sqlite-crud/db.py). main.py imports this module exactly as it
did before and was not changed at all: swapping the database touched this
file only.
"""

import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

load_dotenv()  # reads DATABASE_URL from .env when you run outside Docker

DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql://tasks:tasks@localhost:5432/tasks"
)
SCHEMA_FILE = Path(__file__).parent / "schema.sql"

SEED_TASKS = [
    ("Buy milk", False),
    ("Read the SQLite docs", False),
    ("Push assignment 2 to GitHub", True),
]


def get_connection() -> psycopg.Connection:
    # "with get_connection() as conn" commits on success, rolls back on error
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def init_db() -> None:
    """Run schema.sql (idempotent) and seed only when the table is empty."""
    with get_connection() as conn:
        conn.execute(SCHEMA_FILE.read_text())
        count = conn.execute("SELECT COUNT(*) AS n FROM tasks").fetchone()["n"]
        if count == 0:
            with conn.cursor() as cur:
                cur.executemany(
                    "INSERT INTO tasks (title, done) VALUES (%s, %s)", SEED_TASKS
                )


def list_tasks() -> list[dict]:
    with get_connection() as conn:
        return conn.execute("SELECT id, title, done FROM tasks ORDER BY id").fetchall()


def get_task(task_id: int) -> dict | None:
    with get_connection() as conn:
        return conn.execute(
            "SELECT id, title, done FROM tasks WHERE id = %s", (task_id,)
        ).fetchone()


def create_task(title: str, done: bool = False) -> dict:
    with get_connection() as conn:
        return conn.execute(
            "INSERT INTO tasks (title, done) VALUES (%s, %s) RETURNING id, title, done",
            (title, done),
        ).fetchone()


def update_task(task_id: int, title: str, done: bool | None) -> dict | None:
    # COALESCE keeps the current value when done is left out (None)
    with get_connection() as conn:
        return conn.execute(
            """
            UPDATE tasks SET title = %s, done = COALESCE(%s, done)
            WHERE id = %s
            RETURNING id, title, done
            """,
            (title, done, task_id),
        ).fetchone()


def delete_task(task_id: int) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM tasks WHERE id = %s", (task_id,))
        return cur.rowcount > 0
