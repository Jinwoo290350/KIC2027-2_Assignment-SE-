"""All SQL lives here. Values are always bound with :name, never formatted in.

The same SQL runs on SQLite (local) and Postgres (deployed); see database.py.
"""

import json
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any

from .calculator import DcaResult
from .database import Db
from .schemas import PlanCreate

SUMMARY_COLUMNS = """
    id, name, initial_amount, monthly_amount, years, annual_return_pct,
    total_principal, total_profit, total_value, created_at
"""


def create_plan(db: Db, plan: PlanCreate, result: DcaResult) -> int:
    # RETURNING id works in both SQLite (3.35+) and Postgres, unlike lastrowid.
    row = db.execute(
        """
        INSERT INTO plans (
            name, initial_amount, monthly_amount, years, annual_return_pct,
            total_principal, total_profit, total_value, yearly_breakdown, created_at
        ) VALUES (
            :name, :initial_amount, :monthly_amount, :years, :annual_return_pct,
            :total_principal, :total_profit, :total_value, :yearly_breakdown, :created_at
        )
        RETURNING id
        """,
        {
            **plan.model_dump(),
            "total_principal": result.total_principal,
            "total_profit": result.total_profit,
            "total_value": result.total_value,
            "yearly_breakdown": json.dumps([asdict(r) for r in result.yearly_breakdown]),
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        },
    ).fetchone()
    db.commit()
    return row["id"]


def count_plans(db: Db) -> int:
    return db.execute("SELECT COUNT(*) AS n FROM plans").fetchone()["n"]


def list_plans(db: Db) -> list[dict[str, Any]]:
    rows = db.execute(f"SELECT {SUMMARY_COLUMNS} FROM plans ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]


def get_plan(db: Db, plan_id: int) -> dict[str, Any] | None:
    row = db.execute("SELECT * FROM plans WHERE id = :id", {"id": plan_id}).fetchone()
    if row is None:
        return None
    plan = dict(row)
    plan["yearly_breakdown"] = json.loads(plan["yearly_breakdown"])
    return plan


def delete_plan(db: Db, plan_id: int) -> bool:
    cursor = db.execute("DELETE FROM plans WHERE id = :id", {"id": plan_id})
    db.commit()
    return cursor.rowcount > 0
