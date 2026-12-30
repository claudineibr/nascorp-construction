import argparse
import asyncio
import json
import logging
from collections import defaultdict
from datetime import date
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
from uuid import UUID, uuid5

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

from app.domain.services.measurement_rounding import allocate_bulletin, cents


logger = logging.getLogger("construction.history")


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Line(Record):
    item_id: UUID
    unit_id: UUID | None = None
    quantity: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    price: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    unit: str = Field(min_length=1, max_length=20)


class Bulletin(Record):
    reference: str = Field(min_length=1, max_length=60)
    evidence: str = Field(min_length=5, max_length=500)
    document_id: UUID
    document_number: str | None = Field(default=None, min_length=1, max_length=60)
    document_description: str | None = Field(default=None, min_length=1, max_length=1000)
    provisional: bool = False
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    competence: date | None = None
    lines: list[Line] = Field(default_factory=list, max_length=5000)


class Recovery(Record):
    company_id: UUID
    project_id: UUID
    supplier_id: UUID
    contract_id: UUID
    version_id: UUID
    budget_id: UUID
    bulletins: list[Bulletin] = Field(min_length=1, max_length=200)


def require(condition, message):
    if not condition:
        raise ValueError(message)


async def provisional_link(query, batch, bulletin, key):
    links = await query("""
        SELECT id,contract_id,payable_document_id,amount,document_snapshot AS snapshot
        FROM construction.construction_subcontract_payables
        WHERE company_id=:company_id AND status='ACTIVE' AND
            (payable_document_id=:doc OR (contract_id=:contract_id AND document_snapshot->>'bulletin_key'=:key))
        FOR UPDATE
    """, doc=bulletin.document_id, key=str(key))
    if links:
        link = links[0]
        require(len(links) == 1 and link.contract_id == batch.contract_id and link.amount == bulletin.amount
                and link.payable_document_id == bulletin.document_id and link.snapshot.get("kind") == "PROVISIONAL"
                and link.snapshot.get("bulletin_key") == str(key)
                and (not bulletin.provisional or link.snapshot.get("evidence") == bulletin.evidence),
                f"{bulletin.reference} · o título ou boletim já tem outro vínculo.")
    if links or bulletin.provisional:
        require(not await query("""
            SELECT 1 FROM construction.construction_measurements
            WHERE company_id=:company_id AND ((external_accounts_payable_id=:doc AND deleted_at IS NULL)
                OR (subcontract_id=:contract_id AND code LIKE :prefix)) LIMIT 1
        """, doc=bulletin.document_id, prefix=f"HIST-{key.hex[:16]}-%"),
            f"{bulletin.reference} · já existe medição para este título ou boletim.")
    return links[0] if links else None


async def reserve_title(query, bulletin, key, status, operator):
    snapshot = dict(kind="PROVISIONAL", bulletin_key=str(key), reference=bulletin.reference, operator=operator,
                    evidence=bulletin.evidence, original_status=status, number=bulletin.document_number,
                    description=bulletin.document_description)
    await query("""
        INSERT INTO construction.construction_subcontract_payables
            (id,company_id,contract_id,payable_document_id,amount,status,document_snapshot)
        VALUES (:id,:company_id,:contract_id,:doc,:amount,'ACTIVE',CAST(:snapshot AS jsonb))
    """, id=uuid5(key, str(bulletin.document_id)), doc=bulletin.document_id, amount=bulletin.amount,
        snapshot=json.dumps(snapshot, ensure_ascii=False))
    logger.info(f"[history] provisional document={bulletin.document_id} amount={bulletin.amount}")


async def convert_title(query, link, operator):
    changed = await query("""
        UPDATE construction.construction_subcontract_payables
        SET status='REMOVED', updated_at=now(), document_snapshot=document_snapshot ||
            jsonb_build_object('detailed_by',CAST(:operator AS text),'detailed_at',now())
        WHERE id=:id AND company_id=:company_id AND contract_id=:contract_id
            AND status='ACTIVE' AND document_snapshot->>'kind'='PROVISIONAL' RETURNING id
    """, id=link.id, operator=operator)
    require(len(changed) == 1, "O abatimento provisório mudou. Refaça a conferência.")
    logger.info(f"[history] detailed document={link.payable_document_id} amount={link.amount}")


async def check_balance(query):
    balance = (await query("""
        SELECT round(sum((i.quantity-i.consumed_quantity)*(i.material_unit_price+i.labor_unit_price)),2) AS remaining,
            (SELECT coalesce(sum(p.amount),0) FROM construction.construction_subcontract_payables p
                WHERE p.company_id=:company_id AND p.contract_id=:contract_id AND p.status='ACTIVE') AS reserved,
            (SELECT coalesce(sum(b.amount-b.deducted_amount),0) FROM construction.construction_subcontract_direct_bills b
                WHERE b.company_id=:company_id AND b.contract_id=:contract_id AND b.status='ACTIVE') AS credits
        FROM construction.construction_subcontract_items i
        WHERE i.company_id=:company_id AND i.contract_id=:contract_id AND i.active
    """))[0]
    require(balance.remaining is not None and balance.remaining >= balance.reserved + balance.credits,
            "Os títulos e abatimentos ultrapassam o saldo da empreitada.")


async def recover(session, batch, operator):
    require(operator.strip(), "Identifique o responsável pela recuperação.")
    context = batch.model_dump(exclude={"bulletins"})
    company, project, contract = batch.company_id, batch.project_id, batch.contract_id

    async def query(sql, **kwargs):
        result = await session.execute(text(sql), {**context, **kwargs})
        return result.mappings().all() if result.returns_rows else []

    documents = {b.document_id for b in batch.bulletins}
    require(len(documents) == len({b.reference.casefold() for b in batch.bulletins}) == len(batch.bulletins),
            "Boletim ou título repetido no arquivo.")
    for document in sorted(documents):
        await query("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))",
                    key=f"shared-payable:{company}:{document}")
        await query("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))",
                    key=f"subcontract-direct-bill:{company}:{document}")

    headers = await query("""
        SELECT c.valid_from, c.valid_to, p.analytic_cost_center_id AS center, v.sheet, b.data
        FROM construction.construction_subcontracts c
        JOIN construction.construction_projects p ON p.company_id=c.company_id AND p.id=c.project_id
        JOIN construction.construction_subcontract_versions v ON v.company_id=c.company_id AND v.contract_id=c.id
            AND v.version_number=c.released_version AND v.id=:version_id
        JOIN public.construction_budget_records b ON b.company_id=c.company_id AND b.project_id=p.id
            AND b.id=:budget_id AND b.kind='budget' AND b.status='active' AND b.deleted_at IS NULL
        WHERE c.id=:contract_id AND c.company_id=:company_id AND p.id=:project_id
            AND p.deleted_at IS NULL AND p.development_type='CONTRACT_WORK'
            AND c.deleted_at IS NULL AND c.supplier_person_id=:supplier_id AND c.status='RELEASED'
            AND c.pricing_mode='ITEMIZED' AND c.escrow_rate=0 AND c.retention_rate=0
        FOR UPDATE OF c FOR SHARE OF p,v,b
    """)
    require(len(headers) == 1, "Confira empresa, obra, fornecedor, orçamento, versão liberada e retenções.")
    header = headers[0]
    require(all(Decimal(header.sheet[k]) == 0 for k in ("escrow_rate", "retention_rate")),
            "A planilha liberada tem caução ou retenção.")
    snapshots = {UUID(x["id"]): x for x in header.sheet["items"]}
    budget = {line["id"]: line for line in header.data["lines"]}
    items = {i.id: i for i in await query("""
        SELECT i.*, f.sequence_order AS phase_order
        FROM construction.construction_subcontract_items i
        JOIN construction.construction_schedule_phases f ON f.company_id=i.company_id AND f.id=i.schedule_phase_id
            AND f.project_id=:project_id AND f.status<>'cancelled'
        WHERE i.company_id=:company_id AND i.contract_id=:contract_id AND i.active AND i.budget_id=:budget_id
        ORDER BY i.id FOR UPDATE OF i FOR SHARE OF f
    """)}
    units = {u.id for u in await query("""
        SELECT id FROM construction.construction_units
        WHERE company_id=:company_id AND project_id=:project_id AND deleted_at IS NULL FOR SHARE
    """)}
    require(not await query("""
        SELECT 1 FROM public.purchase_orders
        WHERE company_id=:company_id AND project_id=:project_id AND supplier_person_id=:supplier_id
            AND deleted_at IS NULL AND status IN ('OPEN','PARTIALLY_RECEIVED') LIMIT 1
    """), "Confira o pedido em aberto deste fornecedor antes de recuperar a empreitada.")
    operational = await query("""
        SELECT 1 FROM construction.construction_measurements
        WHERE company_id=:company_id AND project_id=:project_id AND subcontract_id=:contract_id
            AND deleted_at IS NULL AND measurement_type IS DISTINCT FROM 'HISTORICAL' LIMIT 1
    """)
    require(not await query("""
        SELECT 1 FROM public.construction_budget_records
        WHERE company_id=:company_id AND project_id=:project_id AND kind='assignment' AND status='active'
            AND deleted_at IS NULL AND data->'origin'->>'source'='payable'
            AND data->'origin'->>'document'=ANY(:documents) LIMIT 1
    """, documents=[str(d) for d in documents]), "Confira a classificação manual dos títulos no orçamento.")
    usage = defaultdict(Decimal)
    report = []
    for bulletin in batch.bulletins:
        doc = bulletin.document_id
        reference = bulletin.reference
        require(bulletin.provisional != bool(bulletin.lines),
                f"{reference} · informe os serviços ou indique explicitamente o abatimento provisório sem itens.")
        require(bulletin.document_number or bulletin.document_description,
                f"{reference} · confirme a descrição original do título sem número.")
        titles = await query("""
            SELECT d.id, d.status, i.due_date FROM public.accounts_payable_documents d
            JOIN public.accounts_payable_installments i ON i.company_id=d.company_id AND i.document_id=d.id
                AND i.deleted_at IS NULL
            WHERE d.id=:doc AND d.company_id=:company_id AND d.person_id=:supplier_id
                AND d.document_number IS NOT DISTINCT FROM :number AND d.total_amount=:amount AND d.deleted_at IS NULL
                AND (CAST(:description AS text) IS NULL OR btrim(d.description)=:description)
                AND d.approval_status='APPROVED' AND d.origin_type='EXPENSE' AND d.origin_id IS NULL
                AND coalesce(d.discount_amount,0)=0 AND coalesce(d.freight_amount,0)=0
                AND d.installments=1 AND i.original_amount=d.total_amount
                AND ((d.status='PAID' AND i.status='PAID' AND i.paid_amount=d.total_amount AND i.outstanding_amount=0)
                    OR (d.status='OPEN' AND i.status='OPEN' AND coalesce(i.paid_amount,0)=0
                        AND i.paid_at IS NULL AND i.outstanding_amount=d.total_amount))
                AND NOT EXISTS (SELECT 1 FROM public.purchase_order_documents po
                    WHERE po.company_id=d.company_id AND po.payable_document_id=d.id AND po.deleted_at IS NULL)
                AND NOT EXISTS (SELECT 1 FROM public.accounts_payable_taxes t
                    WHERE t.document_id=d.id AND t.deleted_at IS NULL AND t.retained AND t.tax_amount<>0)
                AND (SELECT count(*) FROM public.accounts_payable_cost_allocations a
                    WHERE a.document_id=d.id AND a.deleted_at IS NULL)=1
                AND EXISTS (SELECT 1 FROM public.accounts_payable_cost_allocations a
                    WHERE a.document_id=d.id AND a.deleted_at IS NULL AND a.cost_center_id=:center
                    AND a.schedule_phase_id IS NULL AND a.percentage=100
                    AND coalesce(a.allocated_amount,d.total_amount)=d.total_amount)
                AND NOT EXISTS (SELECT 1 FROM construction.construction_subcontract_direct_bills l
                    WHERE l.company_id=d.company_id AND l.payable_document_id=d.id AND l.status='ACTIVE')
            FOR SHARE OF d,i
        """, doc=doc, number=bulletin.document_number, description=bulletin.document_description,
            amount=bulletin.amount, center=header.center)
        require(len(titles) == 1, f"{reference} · confira título, parcela paga ou aberta, rateio e vínculos.")
        title = titles[0]
        if bulletin.competence:
            require(header.valid_from <= bulletin.competence and
                    (not header.valid_to or bulletin.competence <= header.valid_to), f"{reference} · fora da vigência.")
        batch_key = uuid5(contract, reference.casefold())
        pending = await provisional_link(query, batch, bulletin, batch_key)
        if bulletin.provisional:
            require(not operational or pending, f"{reference} · concilie as medições operacionais antes de importar.")
            if not pending:
                await reserve_title(query, bulletin, batch_key, title.status, operator)
            report.append(dict(reference=reference, document=bulletin.document_number, document_id=str(doc),
                               status=title.status, amount=str(bulletin.amount), measurements=0, items=0, units=0,
                               provisional=True, result="preservado" if pending else "abatido"))
            continue
        lines = {}
        groups = defaultdict(list)
        for line in bulletin.lines:
            item = items.get(line.item_id)
            snap = snapshots.get(line.item_id)
            require(item and snap, f"{reference} · serviço fora da versão ou etapa inválida.")
            destination = budget.get(str(item.budget_line_id))
            require(destination and destination["phase_id"] == str(item.schedule_phase_id)
                    and destination["unit"] == item.unit_of_measure == snap["unit_of_measure"] == line.unit
                    and snap["budget_id"] == str(batch.budget_id) and snap["budget_line_id"] == destination["id"]
                    and snap["schedule_phase_id"] == destination["phase_id"]
                    and item.quantity == Decimal(snap["quantity"])
                    and item.material_unit_price == Decimal(snap["material_unit_price"])
                    and item.labor_unit_price == Decimal(snap["labor_unit_price"])
                    and item.material_unit_price + item.labor_unit_price == line.price
                    and line.price <= Decimal(destination["unit_price"]),
                    f"{reference} · preço, unidade ou vínculo divergente no item {item.sequence_number}.")
            require(line.unit_id is None or line.unit_id in units, f"{reference} · unidade fora da obra.")
            key = (line.item_id, line.unit_id)
            require(key not in lines, f"{reference} · item repetido na mesma unidade.")
            lines[key] = (item.phase_order, item.sequence_number, line.quantity,
                          item.material_unit_price, item.labor_unit_price)
            groups[item.schedule_phase_id, line.unit_id].append(key)
        require(len({bool(line.unit_id) for line in bulletin.lines}) == 1,
                f"{reference} · não misture o consolidado com o detalhamento por unidade.")
        split = allocate_bulletin(lines, bulletin.amount)
        ordered = sorted(bulletin.lines, key=lambda row: (str(row.item_id), str(row.unit_id)))
        canonical = bulletin.model_copy(update={"lines": ordered})
        fingerprint = sha256(canonical.model_dump_json(exclude={"provisional", "document_description"}).encode()).hexdigest()
        ids = {g: uuid5(batch_key, f"{g[0]}:{g[1]}") for g in groups}
        existing = await query("""
            SELECT id, project_id, supplier_person_id, subcontract_id, subcontract_version_id, external_accounts_payable_id,
                external_accounts_payable_shared, status, deleted_at, measurement_type, document_number, competence_date
            FROM construction.construction_measurements
            WHERE company_id=:company_id AND (
                (external_accounts_payable_id=:doc AND deleted_at IS NULL) OR
                (subcontract_id=:contract_id AND (code LIKE :prefix OR id=ANY(:ids)))
            ) FOR UPDATE
        """, doc=doc, prefix=f"HIST-{batch_key.hex[:16]}-%", ids=list(ids.values()))
        if existing:
            require({m.id for m in existing} == set(ids.values()) and all(
                m.project_id == project and m.subcontract_id == contract and m.subcontract_version_id == batch.version_id
                and m.external_accounts_payable_id == doc and m.external_accounts_payable_shared
                and m.supplier_person_id == batch.supplier_id and m.document_number == bulletin.document_number
                and m.competence_date == bulletin.competence
                and m.status == ("paid" if title.status == "PAID" else "approved")
                and not m.deleted_at and m.measurement_type == "HISTORICAL"
                for m in existing), f"{reference} · título ou referência já utilizado, ou recuperação parcial.")
        else:
            require(pending or not operational, f"{reference} · concilie antes as medições operacionais.")
            for line in bulletin.lines:
                usage[line.item_id] += line.quantity
                item = items[line.item_id]
                require(item.consumed_quantity + usage[line.item_id] <= item.quantity,
                        f"{reference} · saldo insuficiente no serviço {item.sequence_number}.")
            if pending:
                await convert_title(query, pending, operator)
            await save_history(query, bulletin, title, groups, ids, batch_key, lines, split,
                               snapshots, fingerprint, operator)
        await verify_history(query, ids, lines, split, fingerprint, bulletin)
        report.append(dict(reference=reference, document=bulletin.document_number, amount=str(bulletin.amount),
                           measurements=len(groups), items=len(lines), units=len({u for _, u in groups if u}),
                           rounding=str(bulletin.amount - sum(cents(q * (m + l)) for _, _, q, m, l in lines.values())),
                           status=title.status, provisional=False, document_id=str(doc),
                           result="preservado" if existing else "detalhado" if pending else "recuperado"))
    for item_id, quantity in usage.items():
        await query("""
            UPDATE construction.construction_subcontract_items SET consumed_quantity=consumed_quantity+:quantity,
                updated_at=now() WHERE company_id=:company_id AND contract_id=:contract_id AND id=:item
        """, quantity=quantity, item=item_id)
    require(not await query("""
        SELECT i.id FROM construction.construction_subcontract_items i
        LEFT JOIN construction.construction_subcontract_consumptions u
            ON u.company_id=i.company_id AND u.contract_item_id=i.id AND u.status='POSTED'
        WHERE i.company_id=:company_id AND i.contract_id=:contract_id
        GROUP BY i.id HAVING i.consumed_quantity<>coalesce(sum(u.quantity),0) OR i.consumed_quantity>i.quantity
        LIMIT 1
    """), "O consumo registrado não corresponde ao saldo dos serviços do contrato.")
    await check_balance(query)
    logger.info(f"[history] checked company={company} contract={contract} bulletins={len(report)} "
                f"total={sum(b.amount for b in batch.bulletins)} updated_items={len(usage)}")
    return report


async def save_history(query, bulletin, title, groups, ids, batch_key, lines, split, snapshots, fingerprint, operator):
    for group, keys in groups.items():
        phase, unit = group
        mid = ids[group]
        total = sum(sum(split[k]) for k in keys)
        require(total > 0, "Medição sem valor após distribuição dos centavos.")
        await query("""
            INSERT INTO construction.construction_measurements
                (id, company_id, project_id, supplier_person_id, subcontract_id, subcontract_version_id,
                 schedule_phase_id, unit_id, code, description, competence_date, due_date, purpose, measurement_type,
                 status, approval_cycle, gross_amount, net_amount, measured_amount, retentions_amount, document_number,
                 external_accounts_payable_id, external_accounts_payable_shared, external_accounts_payable_status)
            VALUES (:id,:company_id,:project_id,:supplier_id,:contract_id,:version_id,:phase,:unit,:code,:description,
                :competence,:due,'CONTRACT','HISTORICAL',:state,0,:total,:total,:total,0,:number,:doc,true,:financial)
        """, id=mid, phase=phase, unit=unit, code=f"HIST-{batch_key.hex[:16]}-{mid.hex[:16]}",
            description=f"Histórico · {bulletin.reference} · {bulletin.evidence} · Sem vistoria registrada pelo importador.",
            competence=bulletin.competence, due=title.due_date, total=total, number=bulletin.document_number,
            doc=bulletin.document_id, financial=title.status, state="paid" if title.status == "PAID" else "approved")
        for n, key in enumerate(sorted(keys, key=lambda k: lines[k][1]), 1):
            item_id = key[0]
            line_id = uuid5(mid, str(item_id))
            snap = snapshots[item_id]
            material, labor = split[key]
            _, _, quantity, mp, lp = lines[key]
            original = cents(quantity * (mp + lp))
            record = dict(reference=bulletin.reference, evidence=bulletin.evidence, fingerprint=fingerprint,
                          operator=operator, original=str(original), delta=str(material + labor - original))
            await query("""
                INSERT INTO construction.construction_measurement_items
                    (id, company_id, measurement_id, sequence_number, description, amount, subcontract_item_id,
                     quantity, contract_snapshot, inspection_status)
                VALUES (:id,:company_id,:mid,:n,:description,:amount,:item,:quantity,CAST(:snap AS jsonb),'pending')
            """, id=line_id, mid=mid, n=n, description=snap["description"], amount=material + labor,
                item=item_id, quantity=quantity, snap=json.dumps({**snap, "recovery": record}, ensure_ascii=False))
            await query("""
                INSERT INTO construction.construction_subcontract_consumptions
                    (id, company_id, contract_item_id, version_id, measurement_id, measurement_item_id,
                     approval_cycle, quantity, material_amount, labor_amount, status)
                VALUES (:id,:company_id,:item,:version_id,:mid,:line,0,:quantity,:material,:labor,'POSTED')
            """, id=uuid5(line_id, "usage"), item=item_id, mid=mid, line=line_id, quantity=quantity,
                material=material, labor=labor)


async def verify_history(query, ids, lines, split, fingerprint, bulletin):
    rows = await query("""
        SELECT m.id,m.unit_id,m.schedule_phase_id,m.net_amount,m.gross_amount,m.measured_amount,
            l.subcontract_item_id AS item,l.quantity,l.amount,l.contract_snapshot->'recovery'->>'fingerprint' AS digest,
            u.material_amount,u.labor_amount
        FROM construction.construction_measurements m
        JOIN construction.construction_measurement_items l ON l.measurement_id=m.id AND l.company_id=m.company_id
        LEFT JOIN construction.construction_subcontract_consumptions u
            ON u.measurement_id=m.id AND u.measurement_item_id=l.id AND u.company_id=m.company_id
            AND u.contract_item_id=l.subcontract_item_id AND u.quantity=l.quantity AND u.version_id=:version_id
            AND u.status='POSTED' AND u.approval_cycle=m.approval_cycle
        WHERE m.company_id=:company_id AND m.project_id=:project_id AND m.subcontract_id=:contract_id
            AND m.external_accounts_payable_id=:doc AND m.deleted_at IS NULL
    """, doc=bulletin.document_id)
    totals = defaultdict(Decimal)
    require(len(rows) == len(lines) and {(r.item, r.unit_id) for r in rows} == set(lines),
            "As linhas gravadas não correspondem ao boletim.")
    for r in rows:
        key = r.item, r.unit_id
        require(r.digest == fingerprint and ids.get((r.schedule_phase_id, r.unit_id)) == r.id
                and r.quantity == lines[key][2] and (r.material_amount, r.labor_amount) == split[key]
                and r.amount == sum(split[key]), "Divergência no histórico ou no consumo. Nenhuma alteração aplicada.")
        totals[r.id] += r.amount
    require(sum(totals.values()) == bulletin.amount and all(
        totals[r.id] == r.gross_amount == r.measured_amount == r.net_amount for r in rows
    ), "O histórico não confere com o título.")


async def main():
    from app.infrastructure.database.session import AsyncSessionLocal, engine

    parser = argparse.ArgumentParser(description="Reconcilia boletins históricos com despesas pagas ou em aberto.")
    parser.add_argument("file", type=Path)
    parser.add_argument("--operator", required=True)
    parser.add_argument("--apply", type=UUID, help="Para gravar, informe o UUID do contrato conferido na prévia.")
    args = parser.parse_args()
    batch = Recovery.model_validate_json(args.file.read_bytes())
    require(not args.apply or args.apply == batch.contract_id, "O contrato informado não corresponde ao arquivo.")
    try:
        async with AsyncSessionLocal() as session:
            await session.execute(text("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE"))
            await session.execute(text("SET LOCAL lock_timeout = '5s'"))
            logger.info(f"[history] start company={batch.company_id} project={batch.project_id} contract={batch.contract_id}")
            result = await recover(session, batch, args.operator)
            if args.apply:
                await session.commit()
            else:
                await session.rollback()
            print(json.dumps(dict(applied=bool(args.apply), contract=str(batch.contract_id), bulletins=result), indent=2))
    except Exception:
        logger.error(f"[history] aborted company={batch.company_id} contract={batch.contract_id}")
        raise
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
