from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest

from app.domain.constants import ConstructionProcurementStatus
from app.domain.exceptions import ConstructionDomainError
from app.domain.services.construction_project_service import ConstructionProjectService
from app.infrastructure.database.models import ConstructionProcurementRequest
from app.schemas.construction import ConstructionProcurementRequestCreate


def scenario(status="draft"):
    request = ConstructionProcurementRequest(
        id=uuid4(), company_id=uuid4(), project_id=uuid4(), code="RC-TEST",
        title="Compra", estimated_amount=Decimal("20"), discount_amount=Decimal("0"),
        supplier_person_id=uuid4(), created_by_user_id=uuid4(), status=status, submission_revision=0,
    )
    request.items = []
    repository = AsyncMock()
    repository.get_procurement_request.return_value = request
    client = SimpleNamespace(validate_procurement_products=AsyncMock(return_value=[]),
                             get_procurement_statuses=AsyncMock(return_value=[]))
    dispatcher = SimpleNamespace(dispatch=AsyncMock(return_value=SimpleNamespace(response_event=None)))
    events = SimpleNamespace(latest_procurement_event=AsyncMock(return_value=None))
    service = ConstructionProjectService(repository=repository, erp_client=client,
                                         integration_dispatcher=dispatcher, event_repository=events)
    service.get_project = AsyncMock(return_value=SimpleNamespace(
        code="OB-1", name="Obra", status="active", planned_start_date=None, start_date=None,
        expected_end_date=None, actual_end_date=None, estimated_cost=None,
    ))
    return service, repository, client, dispatcher, request


@pytest.mark.asyncio
@pytest.mark.parametrize("error_type", [httpx.ConnectError, httpx.ConnectTimeout])
async def test_connection_failure_rolls_back_submission(error_type):
    service, repository, _, dispatcher, request = scenario()
    dispatcher.dispatch.side_effect = error_type("offline")
    with pytest.raises(ConstructionDomainError) as error:
        await service.submit_procurement_request(company_id=request.company_id,
            procurement_request_id=request.id, actor_user_id=uuid4())
    assert error.value.error_code == "CONSTRUCTION_ERP_UNAVAILABLE"
    repository.rollback.assert_awaited_once()
    repository.commit.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("initial_status", ["draft", "rejected"])
async def test_pending_delivery_reuses_the_enqueued_request(initial_status):
    service, repository, _, dispatcher, request = scenario(initial_status)
    if initial_status == "rejected":
        request.external_procurement_id = uuid4()
        request.external_procurement_status = "REJECTED"
    await service.submit_procurement_request(company_id=request.company_id,
        procurement_request_id=request.id, actor_user_id=uuid4())
    assert request.status == ConstructionProcurementStatus.PENDING_APPROVAL
    assert request.external_procurement_id is None
    repository.commit.assert_awaited_once()
    repository.rollback.assert_not_awaited()
    sent_event = dispatcher.dispatch.await_args.kwargs["event"]
    service.event_repository.latest_procurement_event.return_value = SimpleNamespace(status="pending")
    await service.submit_procurement_request(company_id=request.company_id,
        procurement_request_id=request.id, actor_user_id=uuid4())
    dispatcher.dispatch.assert_awaited_once()
    repository.commit.assert_awaited_once()
    assert sent_event.aggregate_id == request.id
    assert sent_event.payload["source_revision"] == request.submission_revision == 1
    assert sent_event.payload["created_by_user_id"] == str(request.created_by_user_id)


@pytest.mark.asyncio
async def test_sync_links_existing_purchase_without_dispatch():
    service, repository, client, dispatcher, request = scenario("pending_approval")
    external_id = uuid4()
    client.get_procurement_statuses.return_value = [{
        "source_id": str(request.id), "external_procurement_id": str(external_id),
        "external_procurement_status": "APPROVED", "source_revision": request.submission_revision,
    }]
    await service.sync_procurement_statuses(company_id=request.company_id, actor_user_id=uuid4(), items=[request])
    assert request.external_procurement_id == external_id
    assert request.status == ConstructionProcurementStatus.APPROVED
    dispatcher.dispatch.assert_not_awaited()
    repository.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_empty_status_snapshot_keeps_unconfirmed_purchase_locked():
    service, _, _, _, request = scenario("pending_approval")
    await service.sync_procurement_statuses(company_id=request.company_id,
        actor_user_id=uuid4(), items=[request])
    assert request.status == ConstructionProcurementStatus.PENDING_APPROVAL
    assert request.external_procurement_id is None


@pytest.mark.asyncio
@pytest.mark.parametrize("error_type", [httpx.ConnectError, httpx.ReadTimeout])
async def test_validation_transport_failure_does_not_send(error_type):
    service, repository, client, dispatcher, request = scenario()
    client.validate_procurement_products.side_effect = error_type("offline")
    with pytest.raises(ConstructionDomainError) as error:
        await service.create_procurement_request(
            company_id=request.company_id, project_id=request.project_id, actor_user_id=uuid4(),
            request=ConstructionProcurementRequestCreate(
                title="Compra", items=[{"product_id": uuid4(), "quantity": "10", "unit_of_measure": "UN"}],
            ),
        )
    assert error.value.error_code == "CONSTRUCTION_PROCUREMENT_PRODUCT_VALIDATION_UNAVAILABLE"
    dispatcher.dispatch.assert_not_awaited()
    repository.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_summary_counts_only_erp_approved_purchases():
    service, repository, client, _, request = scenario()
    client.get_purchase_totals = AsyncMock(return_value={
        "approved_requisition_amount": "50", "committed_order_amount": "30", "realized_amount": "0",
        "legacy_unknown_amount": "0", "measured_amount": "0",
    })
    repository.list_units.return_value = []
    repository.list_measurements.return_value = []
    repository.list_procurement_requests.return_value = [
        SimpleNamespace(status=local, external_procurement_status=external,
                        estimated_amount=Decimal(amount))
        for local, external, amount in [
            ("draft", None, "100"), ("approved", None, "200"),
            ("pending_approval", "PENDING_APPROVAL", "300"),
            ("draft", "APPROVED", "20"), ("sent_to_erp", "ORDERED", "30"),
            ("rejected", "REJECTED", "400"),
        ]
    ]
    result = await service.build_project_summary(company_id=request.company_id, project_id=request.project_id)
    assert result["planned_cost_amount"] == Decimal("50")
    assert result["procurement_approved_count"] == 2
    assert "cost_difference_amount" not in result
