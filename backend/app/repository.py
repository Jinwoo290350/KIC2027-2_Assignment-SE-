"""All SQL lives here. Values are always bound with ? or :name, never formatted in."""

import json
import sqlite3
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any

from .calculator import DcaResult
from .schemas import PlanCreate

SUMMARY_COLUMNS = """
    id, name, initial_amount, monthly_amount, years, annual_return_pct,
    total_principal, total_profit, total_value, created_at
"""


def create_plan(conn: sqlite3.Connection, plan: PlanCreate, result: DcaResult) -> int:
    with conn:  # commits on success, rolls back on error
        cursor = conn.execute(
            """
            INSERT INTO plans (
                name, initial_amount, monthly_amount, years, annual_return_pct,
                total_principal, total_profit, total_value, yearly_breakdown, created_at
            ) VALUES (
                :name, :initial_amount, :monthly_amount, :years, :annual_return_pct,
                :total_principal, :total_profit, :total_value, :yearly_breakdown, :created_at
            )
            """,
            {
                **plan.model_dump(),
                "total_principal": result.total_principal,
                "total_profit": result.total_profit,
                "total_value": result.total_value,
                "yearly_breakdown": json.dumps([asdict(r) for r in result.yearly_breakdown]),
                "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            },
        )
    return cursor.lastrowid


def list_plans(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = conn.execute(f"SELECT {SUMMARY_COLUMNS} FROM plans ORDER BY id DESC")
    return [dict(row) for row in rows]


def get_plan(conn: sqlite3.Connection, plan_id: int) -> dict[str, Any] | None:
    row = conn.execute("SELECT * FROM plans WHERE id = ?", (plan_id,)).fetchone()
    if row is None:
        return None
    plan = dict(row)
    plan["yearly_breakdown"] = json.loads(plan["yearly_breakdown"])
    return plan


def delete_plan(conn: sqlite3.Connection, plan_id: int) -> bool:
    with conn:
        cursor = conn.execute("DELETE FROM plans WHERE id = ?", (plan_id,))
    return cursor.rowcount > 0
