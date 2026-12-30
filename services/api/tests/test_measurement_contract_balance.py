from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from app.domain.exceptions import ConstructionDomainError
from app.domain.services.construction_project_service import ConstructionProjectService
from app.domain.services.subcontract_service import SubcontractService


@pytest.mark.asyncio
@pytest.mark.parametrize("quantities,allowed", [
    ([], False),
    ([("1", "1", True)], False),
    ([("1", "1", True), ("2", "0", False)], False),
    ([("1", "1", True), ("2", "1.5", True)], True),
    ([("1", "0", True)], True),
    ([("0", "0", True)], False),
])
async def test_new_measurement_requires_active_remaining_quantity(quantities, allowed):
    service = SubcontractService(SimpleNamespace(repository=SimpleNamespace(session=MagicMock(), scope=None)))
    contract = SimpleNamespace(id=uuid4(), company_id=uuid4(), code="C-0002", pricing_mode="ITEMIZED")
    items = [SimpleNamespace(quantity=Decimal(quantity), consumed_quantity=Decimal(consumed), active=active)
        for quantity, consumed, active in quantities]
    service.repository.items = AsyncMock(return_value=items)
    service.repository.global_paid_totals = AsyncMock(return_value={})
    if allowed:
        await service.ensure_measurement_balance(contract)
    else:
        with pytest.raises(ConstructionDomainError, match="não possui saldo disponível para nova medição"):
            await service.ensure_measurement_balance(contract)
    service.repository.items.assert_awaited_once_with(contract.company_id, contract.id)


@pytest.mark.asyncio
async def test_provisional_balance_reserves_money_only_until_the_bulletin_is_detailed():
    service = SubcontractService(SimpleNamespace(repository=SimpleNamespace(session=MagicMock(), scope=None)))
    contract = SimpleNamespace(id=uuid4(), company_id=uuid4(), code="C-0003", pricing_mode="ITEMIZED")
    item = SimpleNamespace(id=uuid4(), active=True, quantity=Decimal("10"), consumed_quantity=Decimal("2"),
                           labor_unit_price=Decimal("1.25001"), material_unit_price=Decimal("0"))
    service.repository.items = AsyncMock(return_value=[item])
    service.repository.global_paid_totals = AsyncMock(return_value={contract.id: Decimal("10.00")})

    with pytest.raises(ConstructionDomainError, match="saldo financeiro"):
        await service.ensure_measurement_balance(contract)

    service.repository.global_paid_totals.return_value = {}
    await service.ensure_measurement_balance(contract)
    assert item.consumed_quantity == Decimal("2")


def test_provisional_amount_preserves_the_full_service_balance_and_contract_price():
    contract = SimpleNamespace(id=uuid4(), pricing_mode="ITEMIZED")
    totals = {contract.id: (Decimal("1175000"), Decimal("983471.3942688411"))}
    assert SubcontractService.amounts(contract, totals, {contract.id: Decimal("142292.11")}) == {
        "total_amount": "1175000.00", "unmeasured_amount": "983471.39",
        "provisional_amount": "142292.11", "remaining_amount": "841179.28",
    }


def test_phase_must_match_contract_except_for_legacy_items():
    measurement = SimpleNamespace(schedule_phase_id=uuid4())
    item = {"description": "Pintura"}
    SubcontractService.check_phase(measurement, item)
    SubcontractService.check_phase(measurement, dict(item, schedule_phase_id=str(measurement.schedule_phase_id)))
    with pytest.raises(ConstructionDomainError, match="etapa contratada"):
        SubcontractService.check_phase(measurement, dict(item, schedule_phase_id=str(uuid4())))


def test_linking_an_already_paid_document_updates_approved_measurement():
    measurement = SimpleNamespace(status="approved")
    ConstructionProjectService._apply_accounts_payable_snapshot_from_payload(
        measurement=measurement, payload={"accounts_payable_status": "PAID"})
    assert measurement.status == "paid"
