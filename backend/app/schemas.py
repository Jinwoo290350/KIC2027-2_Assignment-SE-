"""Request validation and response shapes."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

MAX_AMOUNT = 100_000_000

# strict=True rejects "100" and true. allow_inf_nan=False rejects NaN and Infinity.
Number = Annotated[float, Field(strict=True, allow_inf_nan=False)]
PlanName = Annotated[
    str, StringConstraints(strict=True, strip_whitespace=True, min_length=1, max_length=100)
]


class DcaInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    initial_amount: Number = Field(default=0, ge=0, le=MAX_AMOUNT)
    monthly_amount: Number = Field(gt=0, le=MAX_AMOUNT)
    years: int = Field(strict=True, ge=1, le=50)
    annual_return_pct: Number = Field(ge=0, le=100)


class PlanCreate(DcaInput):
    name: PlanName


class YearRowOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    year: int
    principal: float
    profit: float
    value: float


class RangeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    low_return_pct: float
    high_return_pct: float
    low_values: list[float]
    high_values: list[float]


class DcaResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    total_principal: float
    total_profit: float
    total_value: float
    yearly_breakdown: list[YearRowOut]
    range: RangeOut


class PlanSummary(BaseModel):
    id: int
    name: str
    initial_amount: float
    monthly_amount: float
    years: int
    annual_return_pct: float
    total_principal: float
    total_profit: float
    total_value: float
    created_at: str


class PlanDetail(PlanSummary):
    yearly_breakdown: list[YearRowOut]
    range: RangeOut
