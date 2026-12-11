from uuid import uuid4

import httpx
import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.infrastructure.database.session import get_session
from app.infrastructure.repository import data_usage
from app.main import create_app
from tests.integration_database import create_reachable_engine_or_skip


@pytest.mark.asyncio
async def test_internal_usage_scopes_requests_and_details_to_header_company(monkeypatch):
    engine = await create_reachable_engine_or_skip()
    schema = f"usage_{uuid4().hex}"
    a, b = uuid4(), uuid4()
    monkeypatch.setattr(data_usage, "CONSTRUCTION_SCHEMA", schema)
    monkeypatch.setattr(settings, "erp_inbound_service_key", "test-key")
    try:
        async with AsyncSession(engine) as session:
            await session.execute(text(f"CREATE SCHEMA {schema}"))
            await session.execute(text(f"CREATE TABLE {schema}.assistance_requests (id int, company_id uuid)"))
            await session.execute(text(f"CREATE TABLE {schema}.assistance_services (request_id int, payload text)"))
            await session.execute(text(f"INSERT INTO {schema}.assistance_requests VALUES (1, :a), (2, :b)"), {"a": a, "b": b})
            await session.execute(text(f"INSERT INTO {schema}.assistance_services VALUES (1, 'A'), (2, repeat('B', 500))"))

            app = create_app()
            app.dependency_overrides[get_session] = lambda: session
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
                path = "/v1/internal/data-usage"
                for company, row in ((a, 1), (b, 2)):
                    headers = {"X-Service-Key": "test-key", "X-Company-ID": str(company)}
                    expected = await session.scalar(text(f"""
                        SELECT (SELECT pg_column_size(r) FROM {schema}.assistance_requests r WHERE id = :id)
                             + (SELECT pg_column_size(r) FROM {schema}.assistance_services r WHERE request_id = :id)
                    """), {"id": row})
                    result = await client.get(path, headers=headers)
                    assert result.status_code == 200
                    assert result.json() == expected
                denied = await client.get(path, headers={"X-Service-Key": "invalid", "X-Company-ID": str(a)})
                assert denied.status_code == 401
                missing = await client.get(path, headers={"X-Service-Key": "test-key"})
                assert missing.status_code == 422
    finally:
        await engine.dispose()
