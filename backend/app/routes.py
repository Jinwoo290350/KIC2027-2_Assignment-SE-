import sqlite3
from dataclasses import asdict
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, Response, status

from . import repository
from .calculator import calculate_dca, calculate_range
from .database import get_db
from .schemas import DcaInput, DcaResultOut, PlanCreate, PlanDetail, PlanSummary

router = APIRouter(prefix="/api")

INPUT_NAMES = tuple(DcaInput.model_fields)

Db = Annotated[sqlite3.Connection, Depends(get_db)]
# SQLite integers are 64-bit. A larger id would raise OverflowError in the driver.
PlanId = Annotated[int, Path(ge=1, le=2**63 - 1)]


def with_range(inputs: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """Add the low/high cases. They derive from the inputs, so they are never stored."""
    return {**result, "range": calculate_range(**{name: inputs[name] for name in INPUT_NAMES})}


@router.post("/calculate", response_model=DcaResultOut)
def calculate(data: DcaInput):
    inputs = data.model_dump()
    return with_range(inputs, asdict(calculate_dca(**inputs)))


@router.post("/plans", response_model=PlanDetail, status_code=status.HTTP_201_CREATED)
def create_plan(data: PlanCreate, db: Db):
    # Recalculate here. Totals sent by a client could be wrong or forged.
    result = calculate_dca(**data.model_dump(include=set(INPUT_NAMES)))
    plan = repository.get_plan(db, repository.create_plan(db, data, result))
    return with_range(plan, plan)


@router.get("/plans", response_model=list[PlanSummary])
def list_plans(db: Db):
    return repository.list_plans(db)


@router.get("/plans/{plan_id}", response_model=PlanDetail)
def get_plan(plan_id: PlanId, db: Db):
    plan = repository.get_plan(db, plan_id)
    if plan is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Plan not found")
    return with_range(plan, plan)


@router.delete("/plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: PlanId, db: Db):
    if not repository.delete_plan(db, plan_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Plan not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
