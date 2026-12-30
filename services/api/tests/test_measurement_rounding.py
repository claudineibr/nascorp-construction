from decimal import Decimal

import pytest

from app.domain.services.measurement_rounding import allocate_bulletin, cents


@pytest.mark.parametrize("price,expected", [("1.004", "10.04"), ("1.005", "10.05")])
def test_bulletin_allocates_only_rounding_and_is_independent_of_row_order(price, expected):
    lines = {i: (i // 6, i // 2, Decimal(1), Decimal("0.003"), Decimal(price) - Decimal("0.003"))
             for i in range(10)}
    total = Decimal(expected)
    result = allocate_bulletin(lines, total)
    assert result == allocate_bulletin(dict(reversed(list(lines.items()))), total)
    assert sum(sum(pair) for pair in result.values()) == total
    assert all(abs(sum(pair) - Decimal(price)) < Decimal("0.01") for pair in result.values())
    assert all(value == cents(value) and value >= 0 for pair in result.values() for value in pair)
    with pytest.raises(ValueError, match="preços completos"):
        allocate_bulletin(lines, total + Decimal("0.01"))


def test_bulletin_keeps_quantities_and_full_precision_before_rounding():
    lines = {1: ("A", "soil", Decimal("5"), Decimal("0"), Decimal("0.00099999")),
             2: ("B", "mix", Decimal("1.25"), Decimal("1.004"), Decimal("1.004"))}
    result = allocate_bulletin(lines, Decimal("2.51"))
    assert sum(result[1]) == 0
    assert sum(result[2]) == Decimal("2.51")
    assert abs(result[2][0] - result[2][1]) == Decimal("0.01")
