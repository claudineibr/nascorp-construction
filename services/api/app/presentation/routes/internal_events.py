from math import ceil
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import require_service_key
from app.domain.exceptions import ConstructionDomainError
from app.domain.services import ConstructionProjectService
from app.infrastructure.database.session import get_session
from app.infrastructure.repository.construction_repository import ConstructionRepository
from app.infrastructure.repository.data_usage import construction_data_bytes
from app.infrastructure.repository.event_repository import EventRepository
from app.schemas.construction import ConstructionMeasurementResponse, ConstructionProjectResponse, ConstructionUnitResponse
from app.schemas.construction.project import FiscalProjectLookupRequest, FiscalProjectPage
from app.schemas.events import EventEnvelopeRequest
from app.schemas.construction import ConstructionProcurementRequestResponse


router = APIRouter(prefix="/internal", tags=["internal"])


async def get_project_service(session: AsyncSession = Depends(get_session)) -> ConstructionProjectService:
    """Sem escopo por registro, e isso e deliberado.

    Aqui quem chama e o ERP com chave de servico, nao uma pessoa -- nao ha a
    quem restringir, e a obra que o evento cria ainda nao foi concedida a
    ninguem. Restringir este caminho faria o evento de centro de custo nao achar
    a obra que ele mesmo acabou de criar.
    """
    return ConstructionProjectService(
        repository=ConstructionRepository(session=session),
        event_repository=EventRepository(session=session),
    )


@router.get("/data-usage", response_model=int)
async def company_data_usage(
    company_id: UUID = Header(alias="X-Company-ID"),
    _: None = Depends(require_service_key),
    session: AsyncSession = Depends(get_session),
):
    return await construction_data_bytes(session, company_id)


@router.get("/fiscal-projects", response_model=FiscalProjectPage)
async def fiscal_projects(
    company_id: UUID = Header(alias="X-Company-ID"),
    project_id: UUID | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=100),
    _: None = Depends(require_service_key),
    service: ConstructionProjectService = Depends(get_project_service),
):
    items, total = await service.list_fiscal_projects(company_id, project_id, page, page_size)
    return FiscalProjectPage(
        items=items, total=total, page=page, page_size=page_size, total_pages=ceil(total / page_size),
    )


@router.post("/fiscal-projects/lookup", response_model=FiscalProjectPage)
async def lookup_fiscal_projects(
    request: FiscalProjectLookupRequest,
    company_id: UUID = Header(alias="X-Company-ID"),
    _: None = Depends(require_service_key),
    service: ConstructionProjectService = Depends(get_project_service),
):
    items = await service.fiscal_projects_by_ids(company_id, request.project_ids)
    return FiscalProjectPage(
        items=items, total=len(items), page=1, page_size=len(request.project_ids), total_pages=1 if items else 0,
    )


@router.post("/events/erp-cash-received")
async def consume_erp_cash_received_event(request_data: EventEnvelopeRequest,
    _: None = Depends(require_service_key), service: ConstructionProjectService = Depends(get_project_service)):
    try:
        return await service.apply_cash_received_event(event=request_data.to_event_envelope())
    except ConstructionDomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/events/erp-procurement-updated", response_model=ConstructionProcurementRequestResponse)
async def consume_erp_procurement_updated_event(request_data: EventEnvelopeRequest,
    _: None = Depends(require_service_key), service: ConstructionProjectService = Depends(get_project_service)):
    try:
        return await service.apply_procurement_updated_event(event=request_data.to_event_envelope())
    except ConstructionDomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/events/erp-cost-center-created", response_model=ConstructionProjectResponse)
async def consume_erp_cost_center_created_event(
    request_data: EventEnvelopeRequest,
    _: None = Depends(require_service_key),
    service: ConstructionProjectService = Depends(get_project_service),
) -> ConstructionProjectResponse:
    try:
        project = await service.apply_cost_center_created_event(event=request_data.to_event_envelope())
        return ConstructionProjectResponse.model_validate(project)
    except ConstructionDomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/events/erp-accounts-payable-updated", response_model=ConstructionMeasurementResponse)
async def consume_erp_accounts_payable_updated_event(
    request_data: EventEnvelopeRequest,
    _: None = Depends(require_service_key),
    service: ConstructionProjectService = Depends(get_project_service),
) -> ConstructionMeasurementResponse:
    try:
        measurement = await service.apply_accounts_payable_updated_event(event=request_data.to_event_envelope())
        return ConstructionMeasurementResponse.model_validate(measurement)
    except ConstructionDomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/events/erp-contract-status-updated", response_model=ConstructionUnitResponse)
async def consume_erp_contract_status_updated_event(
    request_data: EventEnvelopeRequest,
    _: None = Depends(require_service_key),
    service: ConstructionProjectService = Depends(get_project_service),
) -> ConstructionUnitResponse:
    try:
        unit = await service.apply_contract_status_updated_event(event=request_data.to_event_envelope())
        return ConstructionUnitResponse.model_validate(unit)
    except ConstructionDomainError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
