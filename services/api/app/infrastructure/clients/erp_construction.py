import logging
from datetime import UTC, date, datetime
from decimal import Decimal
from urllib.parse import unquote
from uuid import UUID, uuid4

import httpx

from app.core.config import settings
from app.domain.exceptions import (
    ConstructionDomainError,
    ConstructionInvalidValueError,
    ConstructionNotFoundError,
    ConstructionPersonOutsideCompanyError,
)
from app.domain.events.constants import ConstructionAggregateType, ConstructionEventType, ErpEventType, EventProducer
from app.domain.events.contracts import EventEnvelope
from app.infrastructure.events.json_event_serializer import JsonEventSerializer
from app.schemas.construction.project import ConstructionProjectCoordinates


logger = logging.getLogger(__name__)

class ErpConstructionClient:
    async def current_budget(self, company_id, project_id, authorization):
        headers = {"Authorization": authorization, "X-Company-ID": str(company_id)}
        try:
            async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=14) as client:
                response = await client.get(f"/v1/construction-budgets/projects/{project_id}", headers=headers)
                response.raise_for_status()
                active = response.json()["versions_summary"]["active"]
                if active is None:
                    return None, {}
                budget_id = UUID(active["id"])
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            raise ConstructionInvalidValueError(
                message="Não foi possível conferir o orçamento vigente. Confira a permissão de orçamento e tente novamente."
            ) from exc
        return budget_id, await self.active_budget_lines(company_id, project_id, budget_id, authorization)

    async def active_budget_lines(self, company_id, project_id, budget_id, authorization):
        headers = {"Authorization": authorization, "X-Company-ID": str(company_id)}
        try:
            async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=14) as client:
                response = await client.get(f"/v1/construction-budgets/projects/{project_id}",
                    params={"version_id": str(budget_id)}, headers=headers)
                response.raise_for_status()
                payload = response.json()
                version = payload["version"]
                if version["status"] != "active" or version["id"] != str(budget_id) or version["project_id"] != str(project_id):
                    raise ConstructionInvalidValueError(message="O orçamento mudou. Reabra a planilha e confira os vínculos.")
                return {line["id"]: line for line in version["data"]["lines"]}
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            raise ConstructionInvalidValueError(message="Não foi possível validar o orçamento vigente da obra. Confira o acesso e atualize a planilha.") from exc

    async def unit_of_measure_codes(self, company_id, authorization):
        headers = {"Authorization": authorization, "X-Company-ID": str(company_id)}
        codes = set()
        try:
            async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
                page = 1
                while True:
                    response = await client.get("/v1/unit-of-measure", headers=headers,
                        params={"page": page, "page_size": 200, "scope": "all"})
                    response.raise_for_status()
                    result = response.json()
                    codes.update(unit["code"] for unit in result["items"])
                    if page >= result["total_pages"]:
                        return codes
                    page += 1
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            raise ConstructionInvalidValueError(message="Não foi possível consultar as unidades de medida do ERP. Confira o acesso e tente novamente.") from exc

    EVENT_ENDPOINTS = {
        ConstructionEventType.PROJECT_CREATED: "/v1/internal/construction/events/project-created",
        ConstructionEventType.UNIT_CREATED: "/v1/internal/construction/events/unit-created",
        ConstructionEventType.UNIT_SOLD: "/v1/internal/construction/events/unit-sold",
        ConstructionEventType.UNIT_TRANSFERRED: "/v1/internal/construction/events/unit-transferred",
        ConstructionEventType.UNIT_STATUS_CHANGED: "/v1/internal/construction/events/unit-status-changed",
        ConstructionEventType.PROCUREMENT_REQUESTED: "/v1/internal/construction/events/procurement-requested",
    }
    RESPONSE_EVENT_TYPES = {
        ConstructionEventType.PROJECT_CREATED: ErpEventType.COST_CENTER_CREATED,
        ConstructionEventType.UNIT_CREATED: ErpEventType.COST_CENTER_CREATED,
        ConstructionEventType.UNIT_SOLD: ErpEventType.CONTRACT_RECEIVABLE_CREATED,
        ConstructionEventType.UNIT_TRANSFERRED: ErpEventType.UNIT_TRANSFERRED,
        ConstructionEventType.UNIT_STATUS_CHANGED: ErpEventType.UNIT_RECLASSIFIED,
        ConstructionEventType.PROCUREMENT_REQUESTED: ErpEventType.PROCUREMENT_REQUEST_ACCEPTED,
    }
    RESPONSE_AGGREGATES = {
        ConstructionEventType.PROJECT_CREATED: ("construction_project_id", ConstructionAggregateType.PROJECT),
        ConstructionEventType.UNIT_CREATED: ("construction_unit_id", ConstructionAggregateType.UNIT),
        ConstructionEventType.UNIT_SOLD: ("construction_unit_id", ConstructionAggregateType.UNIT),
        ConstructionEventType.UNIT_TRANSFERRED: ("construction_unit_id", ConstructionAggregateType.UNIT),
        ConstructionEventType.UNIT_STATUS_CHANGED: ("construction_unit_id", ConstructionAggregateType.UNIT),
        ConstructionEventType.PROCUREMENT_REQUESTED: (
            "construction_procurement_request_id",
            ConstructionAggregateType.PROCUREMENT_REQUEST,
        ),
    }

    def __init__(self) -> None:
        self.serializer = JsonEventSerializer()

    async def read_project_file(self, *, company_id, project_id, file_id, authorization, max_bytes):
        context = f"company_id={company_id} project_id={project_id} file_id={file_id}"
        logger.info(f"[project_documents] read_project_file: {context}")
        headers = {"Authorization": authorization, "X-Company-ID": str(company_id)}
        path = f"/v1/construction-project-files/{project_id}/{file_id}/download"
        try:
            async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=20) as client:
                async with client.stream("GET", path, headers=headers) as response:
                    if response.status_code in (403, 404):
                        logger.info(f"[project_documents] project_file_refused: {context} status={response.status_code}")
                        raise ConstructionNotFoundError(resource_name="o arquivo da obra")
                    response.raise_for_status()
                    content = bytearray()
                    async for chunk in response.aiter_bytes():
                        if len(content) + len(chunk) > max_bytes:
                            raise ConstructionInvalidValueError(message="Selecione um documento de até 8 MB.")
                        content.extend(chunk)
                    filename = unquote(response.headers.get("content-disposition", "").partition("filename*=UTF-8''")[2])
        except httpx.HTTPError as exc:
            upstream = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else None
            logger.warning(f"[project_documents] project_file_read_failed: {context} upstream_status={upstream} error={type(exc).__name__}")
            raise ConstructionDomainError(message="Não foi possível abrir o arquivo da obra.", status_code=502) from exc
        logger.info(f"[project_documents] project_file_read: {context} bytes={len(content)}")
        return filename or "Documento", bytes(content)

    async def geocode_address(self, address, *, company_id, actor_user_id, project_id=None):
        trace_id = uuid4().hex
        context = f"trace_id={trace_id} company_id={company_id} actor_user_id={actor_user_id} project_id={project_id}"
        logger.info(f"[project-geocoding] requesting_address_hub: {context}")
        headers = {
            "X-Service-Key": settings.erp_service_key or "",
            "X-Company-ID": str(company_id),
            "X-User-ID": str(actor_user_id),
            "X-Trace-Id": trace_id,
        }
        try:
            async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=14) as client:
                response = await client.post(
                    "/v1/internal/construction/geocode-address",
                    headers=headers,
                    json={**address.model_dump(mode="json"), "is_update": project_id is not None},
                )
                response.raise_for_status()
                payload = response.json()
                result = ConstructionProjectCoordinates.model_validate(payload) if payload is not None else None
        except (httpx.HTTPError, ValueError) as exc:
            status_code = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else None
            logger.warning(f"[project-geocoding] address_hub_failed: {context} upstream_status={status_code} error={type(exc).__name__}")
            raise ConstructionDomainError(
                message="A busca de coordenadas está indisponível. Você pode informar Latitude e Longitude manualmente.",
                status_code=503,
                error_code="CONSTRUCTION_GEOCODING_UNAVAILABLE",
            ) from exc
        logger.info(f"[project-geocoding] address_hub_completed: {context} matched={result is not None}")
        return result

    async def list_person_summaries(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        search: str | None,
        page: int,
        page_size: int,
        person_id: UUID | None = None,
        business_role: str | None = None,
        construction_unit_buyer: bool = False,
        construction_project_id: UUID | None = None,
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction person lookup integration.")

        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)

        params: dict[str, object] = {
            "page": page,
            "page_size": page_size,
        }
        if search:
            params["search"] = search
        if person_id is not None:
            params["person_id"] = str(person_id)
        if business_role:
            params["business_role"] = business_role
        if construction_unit_buyer:
            params["construction_unit_buyer"] = "true"
            if construction_project_id is not None:
                params["construction_project_id"] = str(construction_project_id)

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(
                "/v1/internal/construction/person-summaries",
                headers=headers,
                params=params,
            )
            response.raise_for_status()
            return response.json()

    async def list_projects_with_diary_today(self, *, company_id: UUID, user_id: UUID | None) -> list[UUID]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction diary lookup.")

        headers = {"X-Service-Key": settings.erp_service_key, "X-Company-ID": str(company_id)}
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get("/v1/internal/construction/diary/today", headers=headers)
            response.raise_for_status()
            return [UUID(value) for value in response.json()["project_ids"]]

    async def get_person_qualification_status(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        person_id: UUID,
    ) -> str:
        """Status de qualificacao do fornecedor, direto do core.

        Degrada para `none` quando o ERP esta indisponivel -- fora do ar, chave
        de servico ausente, erro do core. Pessoa inexistente ou sem vinculo com
        a empresa e recusa, nao degradacao. O aviso
        e informativo e nao pode ser o motivo de a requisicao nao ser salva; se
        isso levantasse excecao, a decisao D7 ("avisa, nao bloqueia") viraria
        bloqueio pela porta dos fundos.
        """
        try:
            payload = await self.list_person_summaries(
                company_id=company_id,
                user_id=user_id,
                search=None,
                page=1,
                page_size=1,
                person_id=person_id,
            )
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 404:
                logger.info(f"[construction] qualification_status: person_not_found company_id={company_id} person_id={person_id}")
                raise ConstructionPersonOutsideCompanyError(label="O fornecedor") from exc
            logger.info(f"[construction] qualification_status: erp_unavailable company_id={company_id} status={exc.response.status_code}")
            return "none"
        except (httpx.RequestError, RuntimeError) as exc:
            logger.info(f"[construction] qualification_status: erp_unavailable company_id={company_id} error={type(exc).__name__}")
            return "none"

        items = [item for item in payload.get("items") or [] if str(item.get("id")) == str(person_id)]
        if not items:
            logger.info(f"[construction] qualification_status: person_outside_company company_id={company_id} person_id={person_id}")
            raise ConstructionPersonOutsideCompanyError(label="O fornecedor")
        return str(items[0].get("qualification_status") or "none")

    async def validate_procurement_products(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        product_ids: list[UUID],
    ) -> list[dict[str, object]]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction product validation.")
        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                "/v1/internal/construction/procurement-products/validate",
                headers=headers,
                json={"product_ids": [str(product_id) for product_id in product_ids]},
            )
            response.raise_for_status()
            payload = response.json()
        return list(payload.get("items") or [])

    async def get_procurement_statuses(self, *, company_id: UUID, user_id: UUID | None, source_ids: list[UUID]):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=3) as client:
            response = await client.post("/v1/internal/construction/procurement-requests/reconcile", headers=headers, json={"source_ids": [str(value) for value in source_ids]})
            response.raise_for_status()
            return list(response.json().get("items") or [])

    async def get_purchase_totals(self, *, company_id, project_id, user_id):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/projects/{project_id}/purchase-totals", headers=headers)
            response.raise_for_status()
            return response.json()

    async def get_direct_billing_document(self, *, company_id, project_id, document_id, user_id):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/projects/{project_id}/direct-billing-documents/{document_id}", headers=headers)
            response.raise_for_status()
            return response.json()

    async def list_direct_billing_documents(self, *, company_id, project_id, user_id, search=None):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/projects/{project_id}/direct-billing-documents",
                headers=headers, params={"search": search or ""})
            response.raise_for_status()
            return response.json()

    async def list_measurement_payable_candidates(self, *, company_id, measurement_id, user_id, search=None):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/measurements/{measurement_id}/payable-candidates",
                headers=headers, params={"search": search or ""})
            response.raise_for_status()
            return response.json()

    async def link_measurement_payable(self, *, company_id, measurement_id, user_id, payable_document_id):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=15) as client:
            response = await client.post(f"/v1/internal/construction/measurements/{measurement_id}/link-payable",
                headers=headers, json={"payable_document_id": str(payable_document_id)})
            response.raise_for_status()
            return response.json()

    async def list_shared_payable_candidates(self, *, company_id, project_id, user_id, supplier_person_id, search=None):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/projects/{project_id}/shared-payable-candidates",
                headers=headers, params={"supplier_person_id": str(supplier_person_id), "search": search or ""})
            response.raise_for_status()
            return response.json()

    async def list_shared_payables(self, *, company_id, project_id, user_id, subcontract_id=None, without_contract=False):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        params = {}
        if subcontract_id:
            params["subcontract_id"] = str(subcontract_id)
        if without_contract:
            params["without_contract"] = "true"
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(f"/v1/internal/construction/projects/{project_id}/shared-payables",
                headers=headers, params=params)
            response.raise_for_status()
            return response.json()

    async def check_shared_payable(self, *, company_id, project_id, user_id, payable_document_id, supplier_person_id):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                f"/v1/internal/construction/projects/{project_id}/shared-payables/{payable_document_id}/check",
                headers=headers, json={"supplier_person_id": str(supplier_person_id)})
            response.raise_for_status()
            return response.json()

    async def cancel_measurement_payable(self, *, company_id, measurement_id, user_id, reason):
        headers = {"X-Service-Key": settings.erp_service_key or "", "X-Company-ID": str(company_id)}
        if user_id:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=15) as client:
            response = await client.post(f"/v1/internal/construction/measurements/{measurement_id}/cancel-payable",
                headers=headers, json={"reason": reason})
            response.raise_for_status()
            return response.json()

    async def get_person_name(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        person_id: UUID,
    ) -> str | None:
        """Nome da pessoa, para gravar junto do registro de auditoria.

        Degrada para None em qualquer falha, no mesmo espirito de
        `get_person_qualification_status`: o nome e conveniencia de leitura, e
        o ERP fora do ar nao pode impedir que a alteracao seja gravada -- seria
        perder a auditoria justamente para conseguir escreve-la. O id do usuario
        fica no registro de qualquer jeito e e ele que identifica o autor.
        """
        try:
            payload = await self.list_person_summaries(
                company_id=company_id,
                user_id=user_id,
                search=None,
                page=1,
                page_size=1,
                person_id=person_id,
            )
        except Exception:
            return None

        items = payload.get("items") or []
        if not items:
            return None

        name = items[0].get("name")
        return str(name) if name else None

    async def has_unit_balance_to_charge(self, company_id, unit_id, sale_id, user_id, data):
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for unit charge availability.")
        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                f"/v1/internal/construction/units/{unit_id}/sales/{sale_id}/charge-availability",
                headers=headers,
                json=data,
            )
            response.raise_for_status()
            return response.json()["has_balance_to_charge"] is True

    async def get_unit_payment_plan(
        self,
        *,
        company_id: UUID,
        receivable_id: UUID | None,
        contract_id: UUID | None,
        construction_unit_id: UUID | None = None,
        user_id: UUID | None = None,
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)
        params: dict[str, object] = {}
        if receivable_id is not None:
            params["receivable_id"] = str(receivable_id)

        if contract_id is not None:
            params["contract_id"] = str(contract_id)

        # A unidade sempre vai junto: e por ela que o ERP acha a venda MIGRADA,
        # que nao tem ponteiro nenhum para oferecer.
        if construction_unit_id is not None:
            params["construction_unit_id"] = str(construction_unit_id)

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(
                "/v1/internal/construction/unit-payment-plan",
                headers=headers,
                params=params,
            )
            response.raise_for_status()
            return response.json()

    async def get_receivables_summary(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        receivable_ids: list[UUID],
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction summary integration.")

        # Sem o usuario o ERP nao consegue avaliar permissao de contas a receber
        # e recusa a chamada: a chave de servico diz de onde veio, nao quem pediu.
        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                "/v1/internal/construction/receivables-summary",
                headers=headers,
                json={"receivable_ids": [str(receivable_id) for receivable_id in receivable_ids]},
            )
            response.raise_for_status()
            return response.json()

    async def update_unit_installment(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        receivable_id: UUID,
        installment_number: int,
        changes: dict[str, object],
        construction_unit_id: UUID | None = None,
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        payload: dict[str, object] = {
            "receivable_id": str(receivable_id),
            "installment_number": installment_number,
        }
        if construction_unit_id is not None:
            payload["construction_unit_id"] = str(construction_unit_id)

        payload.update(changes)

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.patch(
                "/v1/internal/construction/unit-installment",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def create_unit_installments(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        receivable_id: UUID,
        starting_number: int,
        count: int,
        first_due_date: date,
        amount: Decimal | None,
    ) -> list[dict[str, object]]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        payload: dict[str, object] = {
            "construction_unit_id": str(construction_unit_id),
            "receivable_id": str(receivable_id),
            "starting_number": starting_number,
            "count": count,
            "first_due_date": first_due_date.isoformat(),
            "amount": format(amount, "f") if amount is not None else None,
        }

        timeout = httpx.Timeout(10, read=50)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=timeout) as client:
            response = await client.post(
                "/v1/internal/construction/unit-installments",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def pay_unit_installment(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        receivable_id: UUID,
        installment_number: int,
        payment: dict[str, object],
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        payload: dict[str, object] = {
            "construction_unit_id": str(construction_unit_id),
            "receivable_id": str(receivable_id),
            "installment_number": installment_number,
        }
        payload.update(payment)

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                "/v1/internal/construction/unit-installment/pay",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def reverse_unit_installment(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        receivable_id: UUID,
        installment_number: int,
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                "/v1/internal/construction/unit-installment/reverse",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                json={
                    "construction_unit_id": str(construction_unit_id),
                    "receivable_id": str(receivable_id),
                    "installment_number": installment_number,
                },
            )
            response.raise_for_status()
            return response.json()

    async def delete_unit_installment(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        receivable_id: UUID,
        installment_number: int,
        reason,
        notification_batch_id=None,
    ) -> None:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=httpx.Timeout(300, connect=10)) as client:
            response = await client.delete(
                "/v1/internal/construction/unit-installment",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                params={
                    "construction_unit_id": str(construction_unit_id),
                    "receivable_id": str(receivable_id),
                    "installment_number": installment_number,
                    "reason": reason,
                    **({"notification_batch_id": str(notification_batch_id)} if notification_batch_id else {}),
                },
            )
            response.raise_for_status()

    async def delete_unit_receivable(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        receivable_id: UUID,
        reason: str,
    ) -> None:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction payment plan integration.")

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.delete(
                "/v1/internal/construction/unit-receivable",
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                params={
                    "construction_unit_id": str(construction_unit_id),
                    "receivable_id": str(receivable_id),
                    "reason": reason,
                },
            )
            response.raise_for_status()

    async def _post_internal(self, *, path: str, company_id: UUID, user_id: UUID | None, payload: dict) -> dict:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction termination integration.")

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=30) as client:
            response = await client.post(
                path,
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def rename_unit_description(self, *, company_id, user_id, cost_center_id, description):
        return await self._post_internal(
            path="/v1/internal/construction/unit-description",
            company_id=company_id, user_id=user_id,
            payload={"cost_center_id": str(cost_center_id), "description": description[:255]},
        )

    async def preview_unit_transfer(self, *, company_id, user_id, payload):
        return await self._post_internal(
            path="/v1/internal/construction/unit-transfer/preview",
            company_id=company_id, user_id=user_id, payload=payload,
        )

    async def preview_unit_termination(self, *, company_id: UUID, user_id: UUID | None, payload: dict) -> dict:
        return await self._post_internal(
            path="/v1/internal/construction/unit-termination/preview",
            company_id=company_id,
            user_id=user_id,
            payload=payload,
        )

    async def apply_unit_termination(self, *, company_id: UUID, user_id: UUID | None, payload: dict) -> dict:
        return await self._post_internal(
            path="/v1/internal/construction/unit-termination",
            company_id=company_id,
            user_id=user_id,
            payload=payload,
        )

    async def reactivate_unit_termination(self, *, company_id: UUID, user_id: UUID | None, payload: dict) -> dict:
        return await self._post_internal(
            path="/v1/internal/construction/unit-termination/reactivate",
            company_id=company_id,
            user_id=user_id,
            payload=payload,
        )

    async def offset_unit_installment_with_credit(
        self, *, company_id: UUID, user_id: UUID | None, payload: dict
    ) -> dict:
        return await self._post_internal(
            path="/v1/internal/construction/unit-installment/credit-offset",
            company_id=company_id,
            user_id=user_id,
            payload=payload,
        )

    async def _get_internal(self, *, path: str, company_id: UUID, user_id: UUID | None, params: dict) -> dict:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction termination integration.")

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.get(
                path,
                headers=self._service_headers(company_id=company_id, user_id=user_id),
                params=params,
            )
            response.raise_for_status()
            return response.json()

    async def list_person_customer_credits(self, *, company_id: UUID, user_id: UUID | None, person_id: UUID) -> dict:
        return await self._get_internal(
            path="/v1/internal/construction/customer-credits",
            company_id=company_id,
            user_id=user_id,
            params={"person_id": str(person_id)},
        )

    def _service_headers(self, *, company_id: UUID, user_id: UUID | None) -> dict[str, str]:
        headers = {
            "X-Service-Key": settings.erp_service_key or "",
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)

        return headers

    async def create_unit_adjustment(
        self,
        *,
        company_id: UUID,
        user_id: UUID | None,
        construction_unit_id: UUID,
        construction_sale_id: UUID,
        amount: Decimal,
        installments: int,
        first_due_date: date,
        reason: str | None,
        cost_center_id: UUID | None,
        unit_code: str,
    ) -> dict[str, object]:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction adjustment integration.")

        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
        }
        if user_id is not None:
            headers["X-User-ID"] = str(user_id)

        payload: dict[str, object] = {
            "construction_unit_id": str(construction_unit_id),
            "construction_sale_id": str(construction_sale_id),
            "unit_code": unit_code,
            "amount": format(amount, "f"),
            "installments": installments,
            "first_due_date": first_due_date.isoformat(),
            "reason": reason,
            "cost_center_id": str(cost_center_id) if cost_center_id is not None else None,
        }

        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                "/v1/internal/construction/unit-adjustment",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def create_cost_center_hierarchy(self, *, event: EventEnvelope) -> EventEnvelope:
        return await self.deliver_event(event=event)

    async def create_contract_and_receivables_from_unit_sale(self, *, event: EventEnvelope) -> EventEnvelope:
        return await self.deliver_event(event=event)

    async def create_procurement_demand_from_request(self, *, event: EventEnvelope) -> EventEnvelope:
        return await self.deliver_event(event=event)

    async def deliver_event(self, *, event: EventEnvelope) -> EventEnvelope:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction ERP integration.")

        endpoint = self.EVENT_ENDPOINTS.get(event.event_type)
        if endpoint is None:
            raise RuntimeError(f"Unsupported Construction ERP event type: {event.event_type}.")

        headers = self._build_headers(event=event)
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=10) as client:
            response = await client.post(
                endpoint,
                headers=headers,
                json=self.serializer.to_dict(event=event),
            )
            response.raise_for_status()
            payload = response.json()

        return self._build_response_event(request_event=event, response_payload=payload)

    def _build_headers(self, *, event: EventEnvelope) -> dict[str, str]:
        headers = {
            "X-Service-Key": settings.erp_service_key or "",
            "X-Company-ID": str(event.company_id),
            "Idempotency-Key": str(event.event_id),
        }
        if event.payload.get("user_id"):
            headers["X-User-ID"] = str(event.payload["user_id"])

        return headers

    def _build_response_event(self, *, request_event: EventEnvelope, response_payload: dict[str, object]) -> EventEnvelope:
        aggregate_id_field_name, aggregate_type = self.RESPONSE_AGGREGATES[request_event.event_type]
        return EventEnvelope(
            event_id=UUID(str(response_payload["event_id"])),
            event_type=str(response_payload.get("event_type") or self.RESPONSE_EVENT_TYPES[request_event.event_type]),
            event_version=int(response_payload["event_version"]),
            company_id=request_event.company_id,
            aggregate_id=UUID(str(response_payload[aggregate_id_field_name])),
            aggregate_type=aggregate_type,
            occurred_at=datetime.now(tz=UTC),
            producer=EventProducer.ERP_API,
            correlation_id=request_event.correlation_id,
            causation_id=request_event.event_id,
            payload=response_payload["payload"],
        )
