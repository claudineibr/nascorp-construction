from datetime import date
from decimal import Decimal
from types import SimpleNamespace as Row
from uuid import uuid4

import pytest

from app.domain.exceptions import ConstructionDomainError
from app.domain.services.measurement_review import group_services_by_phase, item_warnings, unit_share, validate_review
from app.domain.services.subcontract_service import SubcontractService


@pytest.mark.parametrize("quantity,unit,count,first,last", [
    ("60.5", "m³", 50, "1.21", "1.21"), ("8", "UN.", 3, "3", "2"), ("1", "m²", 3, "0.33333334", "0.33333333"),
])
def test_share_preserves_contract(quantity, unit, count, first, last):
    item = {"quantity": quantity, "unit_of_measure": unit}
    shares = [unit_share(item, count, index) for index in range(count)]
    assert sum(shares) == Decimal(quantity)
    assert shares[0] == Decimal(first)
    assert shares[-1] == Decimal(last)


def test_execution_review():
    phase = Row(planned_start_date=date(2026, 1, 1), planned_end_date=date(2026, 2, 1), status="planned")
    item = Row(description="Reaterro", service_template_id=None, subcontract_item_id="a", quantity=Decimal("2"),
               contract_snapshot={"quantity": "4", "unit_of_measure": "m²"}, start_date=phase.planned_start_date,
               end_date=None, occurrences=[])

    def check(previous=(), usage=None):
        return item_warnings([item], phase, previous, usage or {}, [1, 2], 1)

    with pytest.raises(ConstructionDomainError, match="término"):
        check()
    item.end_date = phase.planned_end_date
    item.occurrences.append(Row(status="open"))
    with pytest.raises(ConstructionDomainError, match="ocorrências"):
        check()
    item.occurrences.clear()
    assert not check()
    item.end_date = date(2026, 2, 2)
    warnings = check([("a", None, item.description, "MED-123")], {"a": "1"})
    assert len(warnings) == 3 and "MED-123" in warnings[1] and "já medido 1" in warnings[2]
    measurement = Row(execution_review=None)
    with pytest.raises(ConstructionDomainError, match="justifique"):
        validate_review(measurement, warnings, "   teste curto  ", False)
    validate_review(measurement, warnings, "Complemento após conferência", False)
    validate_review(measurement, warnings, None, True)
    assert measurement.execution_review["reason"] == "Complemento após conferência"
    with pytest.raises(ConstructionDomainError):
        validate_review(measurement, warnings[:1], None, True)
    validate_review(measurement, [], None, False)
    assert measurement.execution_review is None
    phase.status = "cancelled"
    with pytest.raises(ConstructionDomainError, match="cancelada"):
        check()


def test_release_requires_current_links_and_aggregates_lines():
    budget, phase, key = uuid4(), uuid4(), uuid4()
    line = {"unit": "M2", "phase_id": str(phase), "total": "6.00", "label": "Acabamento"}
    item = dict(sequence_number=1, budget_id=budget, budget_line_id=key, schedule_phase_id=phase,
                material_unit_price="0", labor_unit_price="1.5001", quantity="2", consumed_quantity="0",
                unit_of_measure="m²")

    def review(items, reason=None):
        return SubcontractService.review_budget(items, budget, {str(key): line}, reason)

    assert review([item, item]) is None
    for field in ["budget_id", "budget_line_id", "schedule_phase_id", "unit_of_measure"]:
        with pytest.raises(ConstructionDomainError):
            review([{**item, field: "outro"}], "Justificativa não dispensa vínculo")
    missing = {**item, "budget_id": None, "budget_line_id": None}
    assert review([{**missing, "consumed_quantity": "1"}, {**missing, "labor_unit_price": "0"}]) is None
    assert SubcontractService.review_budget([missing], None, {}, None) is None
    with pytest.raises(ConstructionDomainError, match="verba"):
        review([item] * 3)
    assert review([item] * 3, "Reajuste de preço aprovado")["lines"] == [str(key)]


def test_service_phase_inherits_default_without_overwriting_explicit_choice():
    default, override = uuid4(), uuid4()
    measurement = Row(schedule_phase_id=default)
    first = Row(schedule_phase_id=None, description="Aterro")
    second = Row(schedule_phase_id=override, description="Fundação")
    items = [first, second]
    assert group_services_by_phase(measurement, items) == {default: [first], override: [second]}
    measurement.schedule_phase_id = override
    assert group_services_by_phase(measurement, items) == {override: items}
    measurement.schedule_phase_id = None
    with pytest.raises(ConstructionDomainError, match="Aterro"):
        group_services_by_phase(measurement, items)
    first.schedule_phase_id = default
    assert group_services_by_phase(measurement, items) == {default: [first], override: [second]}


@pytest.mark.asyncio
@pytest.mark.parametrize("purpose", ["SERVICE", "CONTRACT"])
async def test_paid_services_cannot_override_the_measurement_phase(purpose):
    from app.domain.services.construction_project_service import ConstructionProjectService

    service = ConstructionProjectService(Row())
    with pytest.raises(ConstructionDomainError, match="etapa da medição"):
        await service._validate_measurement_phase(uuid4(), uuid4(), purpose, uuid4(), service=True)
    with pytest.raises(ConstructionDomainError, match="etapa da medição"):
        await service._validate_measurement_phase(uuid4(), uuid4(), purpose, None)
