from datetime import date, timedelta
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from app.domain.exceptions import ConstructionDomainError, ConstructionNotFoundError
from app.domain.services.construction_project_service import ConstructionProjectService
from app.domain.services.subcontract_service import SubcontractService
from app.schemas.construction.project import ConstructionChecklistReview


@pytest.mark.asyncio
@pytest.mark.parametrize("requested,allowed", [("1.21", True), ("1.21000001", False), ("60.5", False)])
async def test_contract_line_cannot_exceed_remaining_before_approval(requested, allowed):
    company, contract, item = uuid4(), uuid4(), uuid4()
    service = SubcontractService(SimpleNamespace(repository=SimpleNamespace(session=MagicMock(), scope=None)))
    row = SimpleNamespace(id=contract, company_id=company, pricing_mode="ITEMIZED", status="RELEASED")
    version = SimpleNamespace(id=uuid4(), sheet={"items": [{"id": str(item), "quantity": "60.5", "description": "Vala"}]})
    service.get = AsyncMock(return_value=row)
    service.measurement_version = AsyncMock(return_value=version)
    service.repository.active_item = AsyncMock(return_value=SimpleNamespace(
        quantity=Decimal("60.50"), consumed_quantity=Decimal("59.29")))
    parent = SimpleNamespace(company_id=company, subcontract_id=contract, subcontract_version_id=version.id)
    if allowed:
        assert (await service.contract_item(parent, item, Decimal(requested)))[0] == version
    else:
        with pytest.raises(ConstructionDomainError, match="Saldo insuficiente"):
            await service.contract_item(parent, item, Decimal(requested))
    service.repository.active_item.assert_awaited_once_with(company, contract, item)


@pytest.mark.asyncio
async def test_unit_usage_requires_the_same_project():
    projects = SimpleNamespace(repository=SimpleNamespace(session=MagicMock(), scope=None),
                               get_unit=AsyncMock(return_value=SimpleNamespace(project_id=uuid4())))
    service = SubcontractService(projects)
    service.get = AsyncMock(return_value=SimpleNamespace(project_id=uuid4()))
    service.repository.unit_consumption = AsyncMock()
    with pytest.raises(ConstructionNotFoundError):
        await service.detail(uuid4(), uuid4(), unit_id=uuid4())
    service.repository.unit_consumption.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("scenario", [
    "complete", "duplicate", "partial", "foreign", "missing_actor", "inspector", "occurrence",
    "comment", "photo", "reinspection", "rejected", "future", "inverted",
])
async def test_first_checklist_review_is_complete_scoped_and_atomic(scenario):
    company, actor, measurement = uuid4(), uuid4(), uuid4()
    repo = AsyncMock()
    service = ConstructionProjectService(repository=repo)
    service._get_editable_measurement = AsyncMock(return_value=SimpleNamespace(subcontract_id=uuid4()))
    service._resolve_actor_name = AsyncMock(return_value="Inspetor")
    lines = [SimpleNamespace(id=uuid4(), company_id=company, inspector_person_id=None, status="pending",
                             rounds_count=0, rounds=[], requires_comment=False, requires_photo=False) for _ in range(2)]
    item = SimpleNamespace(id=uuid4(), start_date=None, end_date=None, occurrences=[], inspector_person_id=None, inspections=lines)
    repo.list_measurement_items.return_value = [item]
    ids = [line.id for line in lines]
    yesterday = date.today() - timedelta(days=1)
    if scenario == "duplicate":
        ids.append(ids[0])
    if scenario == "partial":
        ids.pop()
    if scenario == "foreign":
        ids[-1] = uuid4()
    if scenario == "missing_actor":
        actor = None
    if scenario == "inspector":
        item.inspector_person_id = uuid4()
    if scenario == "occurrence":
        item.occurrences = [object()]
    if scenario == "comment":
        lines[-1].requires_comment = True
    if scenario == "photo":
        lines[-1].requires_photo = True
    if scenario == "reinspection":
        lines[-1].rounds_count = 1
    if scenario == "rejected":
        lines[-1].status = "non_compliant"
    data = ConstructionChecklistReview(inspection_ids=ids, start_date=yesterday,
        end_date={"future": yesterday + timedelta(days=5), "inverted": yesterday - timedelta(days=1)}.get(scenario, yesterday))
    action = service.review_measurement_checklist(company_id=company, measurement_id=measurement,
        request=data, actor_user_id=uuid4(), actor_person_id=actor)
    if scenario == "complete":
        await action
        assert item.start_date == item.end_date == yesterday
        assert all(line.status == "compliant" for line in lines)
        assert len(repo.add.await_args_list) == 2
        assert all(call.args[0].inspector_person_id == actor for call in repo.add.await_args_list)
        repo.commit.assert_awaited_once()
    else:
        with pytest.raises(ConstructionDomainError):
            await action
        repo.add.assert_not_awaited()
        repo.commit.assert_not_awaited()
