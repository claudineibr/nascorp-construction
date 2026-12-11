from sqlalchemy import text

from app.infrastructure.database.base import CONSTRUCTION_SCHEMA


TABLES = text("""
    SELECT format('%I.%I', n.nspname, c.relname),
           format('%I.assistance_requests', n.nspname),
           EXISTS (SELECT 1 FROM pg_attribute a WHERE a.attrelid = c.oid
                   AND a.attname = 'company_id' AND a.atttypid = 'uuid'::regtype AND NOT a.attisdropped) AS direct,
           c.relname IN ('assistance_contacts', 'assistance_complaints', 'assistance_services', 'assistance_history')
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = :schema AND c.relkind IN ('r', 'p') AND NOT c.relispartition
""")


async def construction_data_bytes(session, company_id):
    rows = await session.execute(TABLES, {"schema": CONSTRUCTION_SCHEMA})
    selects = []
    for relation, requests, direct, through_request in rows:
        if direct:
            source = f"{relation} r WHERE r.company_id = :company_id"
        elif through_request:
            source = f"{relation} r JOIN {requests} p ON p.id = r.request_id WHERE p.company_id = :company_id"
        else:
            continue
        selects.append(f"SELECT sum(pg_column_size(ROW(r.*))) AS bytes FROM {source}")
    if not selects:
        raise RuntimeError("Construction storage tables unavailable")
    union = " UNION ALL ".join(selects)
    result = await session.scalar(text(f"SELECT sum(bytes) FROM ({union}) usage"), {"company_id": company_id})
    return int(result or 0)
