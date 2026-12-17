import pytest

from app.calculator import calculate_dca, calculate_range


def test_known_example():
    result = calculate_dca(10_000, 5_000, 10, 8)
    assert result.total_principal == 610_000
    assert result.total_profit == 312_210.62
    assert result.total_value == 922_210.62


def test_matches_closed_form_annuity_formula():
    initial, monthly, years, pct = 25_000, 3_500, 17, 6.5
    growth = (1 + pct / 100) ** years
    rate = (1 + pct / 100) ** (1 / 12) - 1
    expected = initial * growth + monthly * (growth - 1) / rate
    assert calculate_dca(initial, monthly, years, pct).total_value == pytest.approx(expected, abs=0.01)


def test_annual_return_is_effective():
    # With almost no contributions, 100,000 at 8% must be about 108,000 after a year.
    result = calculate_dca(100_000, 0.01, 1, 8)
    assert result.total_value == pytest.approx(108_000, abs=0.2)


@pytest.mark.parametrize("monthly", [5_000, 0.1, 333.33])
def test_zero_return_has_no_profit(monthly):
    result = calculate_dca(0, monthly, 50, 0)
    assert result.total_profit == 0
    assert result.total_value == result.total_principal


def test_yearly_breakdown():
    rows = calculate_dca(10_000, 5_000, 10, 8).yearly_breakdown
    assert [r.year for r in rows] == list(range(1, 11))
    assert rows[0].principal == 70_000
    for row in rows:
        assert row.principal + row.profit == pytest.approx(row.value, abs=0.001)


def test_range_uses_two_points_either_side():
    result = calculate_range(10_000, 5_000, 10, 8)
    assert (result.low_return_pct, result.high_return_pct) == (6, 10)
    assert result.low_values[-1] == calculate_dca(10_000, 5_000, 10, 6).total_value
    assert result.high_values[-1] == calculate_dca(10_000, 5_000, 10, 10).total_value
    assert len(result.low_values) == len(result.high_values) == 10


def test_range_never_goes_below_zero_return():
    assert calculate_range(0, 1_000, 5, 1).low_return_pct == 0
