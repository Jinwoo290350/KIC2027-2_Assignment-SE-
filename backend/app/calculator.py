"""DCA compound-return calculation. Pure functions: no HTTP, no database."""

from dataclasses import dataclass

MONTHS_PER_YEAR = 12
RANGE_SPREAD_PCT = 2  # how far the low and high cases sit from the expected return


@dataclass(frozen=True)
class YearRow:
    year: int
    principal: float
    profit: float
    value: float


@dataclass(frozen=True)
class DcaResult:
    total_principal: float
    total_profit: float
    total_value: float
    yearly_breakdown: list[YearRow]


def monthly_rate(annual_return_pct: float) -> float:
    """Convert an effective annual return to the equivalent monthly rate.

    Using (1 + r)^(1/12) - 1 rather than r / 12 means that 8% a year
    really grows by 8% after twelve months.
    """
    return (1 + annual_return_pct / 100) ** (1 / MONTHS_PER_YEAR) - 1


def calculate_dca(
    initial_amount: float,
    monthly_amount: float,
    years: int,
    annual_return_pct: float,
) -> DcaResult:
    """Simulate month by month. Each contribution lands at the end of the month."""
    rate = monthly_rate(annual_return_pct)
    value = initial_amount
    rows: list[YearRow] = []

    for year in range(1, years + 1):
        for _ in range(MONTHS_PER_YEAR):
            value = value * (1 + rate) + monthly_amount

        # Round only what we report. `value` keeps full precision for the next year.
        principal = round(initial_amount + monthly_amount * MONTHS_PER_YEAR * year, 2)
        rounded_value = round(value, 2)
        # Derive profit from the rounded numbers so principal + profit == value.
        # max() removes the tiny negative that float error can leave at 0% return.
        profit = max(0.0, round(rounded_value - principal, 2))
        rows.append(YearRow(year, principal, profit, rounded_value))

    last = rows[-1]
    return DcaResult(last.principal, last.profit, last.value, rows)


@dataclass(frozen=True)
class DcaRange:
    """The same plan at a lower and a higher return. Values are per year."""

    low_return_pct: float
    high_return_pct: float
    low_values: list[float]
    high_values: list[float]


def calculate_range(
    initial_amount: float,
    monthly_amount: float,
    years: int,
    annual_return_pct: float,
) -> DcaRange:
    """What-if cases, not a forecast: no probability is attached to them."""
    low = max(0, annual_return_pct - RANGE_SPREAD_PCT)
    high = annual_return_pct + RANGE_SPREAD_PCT

    def values(pct: float) -> list[float]:
        result = calculate_dca(initial_amount, monthly_amount, years, pct)
        return [row.value for row in result.yearly_breakdown]

    return DcaRange(low, high, values(low), values(high))
