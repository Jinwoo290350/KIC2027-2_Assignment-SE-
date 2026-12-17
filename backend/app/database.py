"""SQLite connection and schema."""

import os
import sqlite3
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "dca.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS plans (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    name              TEXT    NOT NULL,
    initial_amount    REAL    NOT NULL CHECK (initial_amount >= 0),
    monthly_amount    REAL    NOT NULL CHECK (monthly_amount > 0),
    years             INTEGER NOT NULL CHECK (years BETWEEN 1 AND 50),
    annual_return_pct REAL    NOT NULL CHECK (annual_return_pct BETWEEN 0 AND 100),
    total_principal   REAL    NOT NULL,
    total_profit      REAL    NOT NULL,
    total_value       REAL    NOT NULL,
    yearly_breakdown  TEXT    NOT NULL,
    created_at        TEXT    NOT NULL
)
"""


def connect() -> sqlite3.Connection:
    path = os.environ.get("DCA_DB_PATH", str(DEFAULT_DB_PATH))
    # FastAPI may run a sync dependency and its endpoint on different threads.
    # Each request still has its own connection, so this is safe.
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with closing(connect()) as conn, conn:
        conn.execute(SCHEMA)


def get_db() -> Iterator[sqlite3.Connection]:
    """One connection per request, always closed afterwards."""
    with closing(connect()) as conn:
        yield conn
