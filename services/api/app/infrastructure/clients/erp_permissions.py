from dataclasses import dataclass
from uuid import UUID

import httpx

from app.core.config import settings


@dataclass(frozen=True)
class EffectivePermissions:
    company_id: UUID
    user_id: UUID
    person_id: UUID | None
    feature_permissions: dict[str, int]
    #: Quais obras este ator enxerga. Vem resolvido do ERP, que e dono da
    #: tabela de concessoes -- Obras nao tem como recalcular isso, e nem
    #: deveria: `role_ids` e descartado neste contrato, entao MASTER nao e
    #: deduzivel aqui. Por isso o ERP manda a resposta pronta, e nao os
    #: insumos para deduzi-la.
    record_access_unrestricted: bool = True
    allowed_project_ids: frozenset[UUID] = frozenset()
    timezone: str = "America/Sao_Paulo"
    can_view_all_unit_signals: bool = False


class ErpPermissionClient:
    async def get_effective_permissions(
        self,
        *,
        company_id: UUID,
        authorization: str,
    ) -> EffectivePermissions:
        if not settings.erp_service_key:
            raise RuntimeError("ERP service key is not configured for Construction permission lookup.")

        headers = {
            "X-Service-Key": settings.erp_service_key,
            "X-Company-ID": str(company_id),
            "Authorization": authorization,
        }
        async with httpx.AsyncClient(base_url=settings.erp_api_url, timeout=httpx.Timeout(20, connect=5)) as client:
            response = await client.get("/v1/internal/construction/permissions", headers=headers)
            response.raise_for_status()
            payload = response.json()

        unrestricted = payload["record_access_unrestricted"]
        if not isinstance(unrestricted, bool):
            raise ValueError("Invalid record access scope from ERP.")
        return EffectivePermissions(
            timezone=payload.get("timezone", "America/Sao_Paulo"),
            can_view_all_unit_signals=payload.get("can_view_all_unit_signals") is True,
            company_id=UUID(payload["company_id"]),
            user_id=UUID(payload["user_id"]),
            person_id=UUID(payload["person_id"]) if payload.get("person_id") else None,
            feature_permissions={key: int(value) for key, value in payload.get("feature_permissions", {}).items()},
            record_access_unrestricted=unrestricted,
            allowed_project_ids=frozenset(UUID(str(value)) for value in payload["allowed_project_ids"]),
        )
