from __future__ import annotations

import hmac
import logging
from typing import Protocol
from uuid import UUID

import httpx
from fastapi import Depends, Header, HTTPException, status

from app.core.config import settings
from app.core.context import ConstructionContext
from app.domain.business_clock import bind_business_timezone
from app.domain.record_scope import ProjectScope
from app.infrastructure.clients import EffectivePermissions, ErpPermissionClient

logger = logging.getLogger(__name__)


class PermissionClient(Protocol):
    async def get_effective_permissions(self, *, company_id: UUID, authorization: str) -> EffectivePermissions:
        raise NotImplementedError


async def get_permission_client() -> PermissionClient:
    return ErpPermissionClient()


async def require_service_key(x_service_key: str = Header(..., alias="X-Service-Key")) -> None:
    expected = settings.erp_inbound_service_key
    if not expected or not hmac.compare_digest(x_service_key.encode(), expected.encode()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Chave de serviço inválida")


async def get_construction_context(
    authorization: str = Header(..., alias="Authorization"),
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    permission_client: PermissionClient = Depends(get_permission_client),
) -> ConstructionContext:
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Cabeçalho de autorização inválido")
    effective_permissions = await _resolve_permissions(
        permission_client=permission_client,
        company_id=x_company_id,
        authorization=f"Bearer {token.strip()}",
    )
    if effective_permissions.company_id != x_company_id:
        logger.warning(
            "construction_permission_denied reason=context_mismatch header_company_id=%s "
            "erp_user_id=%s erp_company_id=%s",
            x_company_id,
            effective_permissions.user_id,
            effective_permissions.company_id,
        )
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Contexto de permissão não confere")

    bind_business_timezone(effective_permissions.timezone)
    return ConstructionContext(
        timezone=effective_permissions.timezone,
        can_view_all_unit_signals=effective_permissions.can_view_all_unit_signals,
        company_id=x_company_id,
        user_id=effective_permissions.user_id,
        person_id=effective_permissions.person_id,
        feature_permissions=effective_permissions.feature_permissions,
        project_scope=(
            ProjectScope.unlimited()
            if effective_permissions.record_access_unrestricted
            else ProjectScope.limited_to(effective_permissions.allowed_project_ids)
        ),
    )


def require_permission(feature: str, action: int):
    async def dependency(ctx: ConstructionContext = Depends(get_construction_context)) -> ConstructionContext:
        if not ctx.can(feature=feature, action=action):
            logger.warning(
                "construction_permission_denied reason=insufficient_permission feature=%s "
                "action_required=%s action_effective=%s user_id=%s company_id=%s features=%s",
                feature,
                action,
                (ctx.feature_permissions or {}).get(feature, 0),
                ctx.user_id,
                ctx.company_id,
                ctx.feature_permissions,
            )
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permissão insuficiente no módulo de Obras")

        return ctx

    return dependency


async def _resolve_permissions(
    *,
    permission_client: PermissionClient,
    company_id: UUID,
    authorization: str,
) -> EffectivePermissions:
    try:
        return await permission_client.get_effective_permissions(company_id=company_id, authorization=authorization)
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning(
            "construction_permission_denied reason=resolve_failed company_id=%s error_type=%s",
            company_id, type(exc).__name__,
        )
        if isinstance(exc, httpx.HTTPStatusError):
            detail = {
                401: "Sessão inválida ou expirada.",
                402: "Regularize a assinatura para continuar.",
                403: "Não foi possível resolver as permissões de Obras.",
                423: "Empresa bloqueada. Entre em contato com o administrador.",
            }.get(exc.response.status_code)
            if detail:
                raise HTTPException(status_code=exc.response.status_code, detail=detail) from exc
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="A consulta de permissões de Obras está temporariamente indisponível. Tente novamente.",
        ) from exc
