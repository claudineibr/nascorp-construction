from sqlalchemy import func, or_, select, text

from app.infrastructure.database.models import ConstructionMeasurement, ConstructionMeasurementItem, ConstructionServiceTemplate, ConstructionUnit
from app.infrastructure.database.models.subcontract import ConstructionSubcontract, ConstructionSubcontractItem, ConstructionSubcontractVersion, ConstructionSubcontractConsumption, ConstructionSubcontractDirectBill, ConstructionSubcontractDeduction, ConstructionSubcontractPayable
from app.infrastructure.repository._project_scope_filters import scope_conditions
from app.infrastructure.repository.measurement_phase import matches_phase


class SubcontractRepository:
    def __init__(self, session, scope=None):
        self.session, self.scope = session, scope

    async def phase_in_use(self, company_id, phase_id):
        item = ConstructionSubcontractItem
        return await self.session.scalar(select(item.id).where(item.company_id == company_id,
            item.schedule_phase_id == phase_id).limit(1))

    async def posted_phases(self, company_id, project_id, contract_id):
        m, c = ConstructionMeasurement, ConstructionSubcontractConsumption
        result = await self.session.execute(select(c.contract_item_id, m.schedule_phase_id)
            .join(m, m.id == c.measurement_id).where(c.company_id == company_id, c.status == "POSTED",
                m.company_id == company_id, m.project_id == project_id, m.subcontract_id == contract_id,
                m.deleted_at.is_(None), m.status.in_(("approved", "paid"))).distinct())
        phases = {}
        for item_id, phase_id in result:
            phases[item_id] = phase_id if item_id not in phases else None
        return phases

    async def lock_code(self, company_id, project_id, code):
        await self.session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
            {"key": f"subcontract:{company_id}:{project_id}:{code.casefold()}"})

    async def by_code(self, company_id, project_id, code):
        return await self.session.scalar(select(ConstructionSubcontract).where(
            ConstructionSubcontract.company_id == company_id, ConstructionSubcontract.project_id == project_id,
            func.lower(ConstructionSubcontract.code) == code.lower()))

    async def get(self, company_id, contract_id, lock=False):
        query = select(ConstructionSubcontract).where(ConstructionSubcontract.company_id == company_id,
            ConstructionSubcontract.id == contract_id, ConstructionSubcontract.deleted_at.is_(None), *scope_conditions(ConstructionSubcontract, self.scope))
        return await self.session.scalar(query.with_for_update().execution_options(populate_existing=True) if lock else query)

    async def list(self, company_id, project_id):
        return (await self.session.scalars(select(ConstructionSubcontract).where(
            ConstructionSubcontract.company_id == company_id, ConstructionSubcontract.project_id == project_id,
            ConstructionSubcontract.deleted_at.is_(None), *scope_conditions(ConstructionSubcontract, self.scope)).order_by(ConstructionSubcontract.code))).all()

    async def measurement_options(self, company_id, project_id):
        c, i = ConstructionSubcontract, ConstructionSubcontractItem
        rows = await self.session.execute(
            select(c.id, i.id, i.description, i.schedule_phase_id).join(c, c.id == i.contract_id).where(
                c.company_id == company_id, i.company_id == company_id, c.project_id == project_id,
                c.deleted_at.is_(None), c.status == "RELEASED", c.pricing_mode == "ITEMIZED",
                i.active.is_(True), i.quantity > i.consumed_quantity,
                *scope_conditions(c, self.scope), *scope_conditions(i, self.scope),
            ).order_by(c.code, i.sequence_number)
        )
        result = {}
        for contract_id, item_id, description, phase in rows:
            result.setdefault(contract_id, []).append({"id": item_id, "label": description, "phase": phase})
        return result

    async def previous_services(self, measurement):
        m, i = ConstructionMeasurement, ConstructionMeasurementItem
        rows = await self.session.execute(
            select(i.subcontract_item_id, i.service_template_id, i.description, m.code)
            .join(m, m.id == i.measurement_id).where(
                m.id != measurement.id, m.company_id == measurement.company_id, i.company_id == measurement.company_id,
                m.project_id == measurement.project_id, m.unit_id == measurement.unit_id,
                m.deleted_at.is_(None), i.deleted_at.is_(None), m.status.in_(("submitted", "in_approval", "approved", "paid")),
                *scope_conditions(m, self.scope), *scope_conditions(i, self.scope),
            ).order_by(m.created_at)
        )
        return rows.all()

    async def phase_pending(self, phase):
        m, c, i = ConstructionMeasurement, ConstructionSubcontract, ConstructionSubcontractItem
        unfinished = await self.session.scalar(select(func.count()).select_from(m).where(
            m.company_id == phase.company_id, m.project_id == phase.project_id,
            matches_phase(phase.company_id, phase.id, self.scope),
            m.deleted_at.is_(None), m.status.in_(("draft", "submitted", "in_approval")),
            *scope_conditions(m, self.scope),
        ))
        remaining = await self.session.scalar(select(func.count()).select_from(i).join(c, c.id == i.contract_id).where(
            c.company_id == phase.company_id, c.project_id == phase.project_id, c.deleted_at.is_(None),
            i.company_id == phase.company_id, c.status == "RELEASED", i.active.is_(True),
            i.schedule_phase_id == phase.id, i.quantity > i.consumed_quantity, *scope_conditions(c, self.scope),
        ))
        return unfinished, remaining

    async def matching_contracts(self, measurement, template_ids, descriptions):
        c, i = ConstructionSubcontract, ConstructionSubcontractItem
        rows = await self.session.execute(
            select(i.service_template_id, c.code).join(c, c.id == i.contract_id).where(
                c.company_id == measurement.company_id, i.company_id == measurement.company_id,
                c.project_id == measurement.project_id, c.status == "RELEASED", c.deleted_at.is_(None),
                c.pricing_mode == "ITEMIZED", i.active.is_(True),
                or_(i.service_template_id.in_(template_ids), func.lower(func.trim(i.description)).in_(descriptions)),
                *scope_conditions(c, self.scope), *scope_conditions(i, self.scope),
            ).distinct().order_by(c.code)
        )
        return rows.all()

    async def unit_consumption(self, company_id, contract_id, project_id, unit_id):
        usage = ConstructionSubcontractConsumption
        measurement = ConstructionMeasurement
        result = await self.session.execute(select(usage.contract_item_id, func.sum(usage.quantity))
            .join(measurement, measurement.id == usage.measurement_id)
            .where(usage.company_id == company_id, measurement.company_id == company_id,
                   measurement.project_id == project_id, measurement.unit_id == unit_id,
                   measurement.subcontract_id == contract_id, measurement.deleted_at.is_(None),
                   usage.status == "POSTED", *scope_conditions(measurement, self.scope))
            .group_by(usage.contract_item_id))
        return {str(key): str(value) for key, value in result.all()}

    async def active_item(self, company_id, contract_id, item_id):
        return await self.session.scalar(select(ConstructionSubcontractItem).where(
            ConstructionSubcontractItem.company_id == company_id, ConstructionSubcontractItem.contract_id == contract_id,
            ConstructionSubcontractItem.id == item_id, ConstructionSubcontractItem.active.is_(True),
            *scope_conditions(ConstructionSubcontractItem, self.scope)))

    async def items(self, company_id, contract_id, lock=False):
        query = select(ConstructionSubcontractItem).where(ConstructionSubcontractItem.company_id == company_id,
            ConstructionSubcontractItem.contract_id == contract_id,
            *scope_conditions(ConstructionSubcontractItem, self.scope)).order_by(ConstructionSubcontractItem.id)
        return (await self.session.scalars(query.with_for_update().execution_options(populate_existing=True) if lock else query)).all()

    async def measured_totals(self, company_id, contract_ids, exclude_measurement_id=None):
        if not contract_ids:
            return {}
        query = select(ConstructionMeasurement.subcontract_id,
            func.coalesce(func.sum(ConstructionMeasurement.gross_amount), 0)).where(
            ConstructionMeasurement.company_id == company_id,
            ConstructionMeasurement.subcontract_id.in_(contract_ids),
            ConstructionMeasurement.deleted_at.is_(None),
            *scope_conditions(ConstructionMeasurement, self.scope))
        if exclude_measurement_id is not None:
            query = query.where(ConstructionMeasurement.id != exclude_measurement_id)
        rows = await self.session.execute(query.group_by(ConstructionMeasurement.subcontract_id))
        return dict(rows.all())

    async def item_totals(self, company_id, contract_ids):
        if not contract_ids:
            return {}
        unit_price = ConstructionSubcontractItem.material_unit_price + ConstructionSubcontractItem.labor_unit_price
        rows = await self.session.execute(select(ConstructionSubcontractItem.contract_id,
            func.coalesce(func.sum(ConstructionSubcontractItem.quantity * unit_price), 0),
            func.coalesce(func.sum((ConstructionSubcontractItem.quantity - ConstructionSubcontractItem.consumed_quantity) * unit_price), 0))
            .where(ConstructionSubcontractItem.company_id == company_id,
                ConstructionSubcontractItem.contract_id.in_(contract_ids), ConstructionSubcontractItem.active.is_(True),
                *scope_conditions(ConstructionSubcontractItem, self.scope))
            .group_by(ConstructionSubcontractItem.contract_id))
        return {contract_id: (total, remaining) for contract_id, total, remaining in rows.all()}

    async def service_template_names(self, company_id, service_template_ids):
        if not service_template_ids:
            return {}
        rows = await self.session.execute(select(ConstructionServiceTemplate.id, ConstructionServiceTemplate.name).where(
            ConstructionServiceTemplate.company_id == company_id, ConstructionServiceTemplate.id.in_(service_template_ids)))
        return dict(rows.all())

    async def version(self, company_id, contract_id, number):
        return await self.session.scalar(select(ConstructionSubcontractVersion).where(
            ConstructionSubcontractVersion.company_id == company_id, ConstructionSubcontractVersion.contract_id == contract_id,
            ConstructionSubcontractVersion.version_number == number,
            *scope_conditions(ConstructionSubcontractVersion, self.scope)))

    async def version_by_id(self, company_id, contract_id, version_id):
        return await self.session.scalar(select(ConstructionSubcontractVersion).where(
            ConstructionSubcontractVersion.company_id == company_id, ConstructionSubcontractVersion.contract_id == contract_id,
            ConstructionSubcontractVersion.id == version_id, *scope_conditions(ConstructionSubcontractVersion, self.scope)))

    async def measurement(self, company_id, measurement_id, lock=False):
        query = select(ConstructionMeasurement).where(ConstructionMeasurement.company_id == company_id,
            ConstructionMeasurement.id == measurement_id, *scope_conditions(ConstructionMeasurement, self.scope))
        return await self.session.scalar(query.with_for_update().execution_options(populate_existing=True) if lock else query)

    async def measurement_items(self, company_id, measurement_id):
        return (await self.session.scalars(select(ConstructionMeasurementItem).where(
            ConstructionMeasurementItem.company_id == company_id, ConstructionMeasurementItem.measurement_id == measurement_id,
            *scope_conditions(ConstructionMeasurementItem, self.scope)).order_by(ConstructionMeasurementItem.id))).all()

    async def posted_lines(self, company_id, contract_id, measurement_ids):
        line, usage = ConstructionMeasurementItem, ConstructionSubcontractConsumption
        item = ConstructionSubcontractItem
        rows = await self.session.execute(
            select(line, usage)
            .join(usage, usage.measurement_item_id == line.id)
            .join(item, item.id == usage.contract_item_id)
            .where(
                line.company_id == company_id, usage.company_id == company_id, item.company_id == company_id,
                item.contract_id == contract_id, line.measurement_id.in_(measurement_ids),
                usage.measurement_id == line.measurement_id, usage.contract_item_id == line.subcontract_item_id,
                usage.status == "POSTED", *scope_conditions(line, self.scope),
            )
            .order_by(line.id).with_for_update(of=(line, usage))
        )
        return rows.all()

    async def consumptions(self, company_id, measurement_id, active_only=True):
        conditions = [ConstructionSubcontractConsumption.company_id == company_id,
            ConstructionSubcontractConsumption.measurement_id == measurement_id,
            *scope_conditions(ConstructionSubcontractConsumption, self.scope)]
        if active_only:
            conditions.append(ConstructionSubcontractConsumption.status == "POSTED")
        return (await self.session.scalars(select(ConstructionSubcontractConsumption).where(*conditions)
            .order_by(ConstructionSubcontractConsumption.id).with_for_update())).all()

    async def item_has_history(self, company_id, item_id):
        return await self.session.scalar(select(ConstructionSubcontractConsumption.id).where(
            ConstructionSubcontractConsumption.company_id == company_id,
            ConstructionSubcontractConsumption.measurement_item_id == item_id).limit(1)) is not None

    async def direct_bills(self, company_id, contract_id, lock=False):
        query = select(ConstructionSubcontractDirectBill).where(ConstructionSubcontractDirectBill.company_id == company_id,
            ConstructionSubcontractDirectBill.contract_id == contract_id,
            ConstructionSubcontractDirectBill.status == "ACTIVE",
            *scope_conditions(ConstructionSubcontractDirectBill, self.scope)).order_by(ConstructionSubcontractDirectBill.id)
        return (await self.session.scalars(query.with_for_update().execution_options(populate_existing=True) if lock else query)).all()

    async def direct_bill_by_document(self, company_id, document_id):
        return await self.session.scalar(select(ConstructionSubcontractDirectBill).where(
            ConstructionSubcontractDirectBill.company_id == company_id,
            ConstructionSubcontractDirectBill.status == "ACTIVE",
            ConstructionSubcontractDirectBill.payable_document_id == document_id))

    async def lock_direct_bill_document(self, company_id, document_id):
        await self.session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),
            {"key": f"subcontract-direct-bill:{company_id}:{document_id}"})

    async def bill_has_open_deductions(self, company_id, bill_id):
        return await self.session.scalar(select(ConstructionSubcontractDeduction.id).where(
            ConstructionSubcontractDeduction.company_id == company_id, ConstructionSubcontractDeduction.direct_bill_id == bill_id,
            ConstructionSubcontractDeduction.status.in_(["DRAFT", "POSTED"])).limit(1)) is not None

    async def deductions(self, company_id, measurement_id):
        return (await self.session.scalars(select(ConstructionSubcontractDeduction).where(
            ConstructionSubcontractDeduction.company_id == company_id,
            ConstructionSubcontractDeduction.measurement_id == measurement_id,
            *scope_conditions(ConstructionSubcontractDeduction, self.scope))
            .order_by(ConstructionSubcontractDeduction.direct_bill_id).with_for_update())).all()

    async def global_paid_totals(self, company_id, contract_ids):
        if not contract_ids:
            return {}
        rows = await self.session.execute(select(ConstructionSubcontractPayable.contract_id,
            func.coalesce(func.sum(ConstructionSubcontractPayable.amount), 0)).where(
            ConstructionSubcontractPayable.company_id == company_id,
            ConstructionSubcontractPayable.contract_id.in_(contract_ids),
            ConstructionSubcontractPayable.status == "ACTIVE",
            *scope_conditions(ConstructionSubcontractPayable, self.scope))
            .group_by(ConstructionSubcontractPayable.contract_id))
        return dict(rows.all())

    async def provisional_bulletins(self, company_id, contract_id):
        link = ConstructionSubcontractPayable
        rows = await self.session.execute(select(link.document_snapshot["reference"].as_string(), link.amount)
            .where(link.company_id == company_id, link.contract_id == contract_id, link.status == "ACTIVE",
                link.document_snapshot["kind"].as_string() == "PROVISIONAL", *scope_conditions(link, self.scope))
            .order_by(link.document_snapshot["reference"].as_string(), link.id))
        return [{"reference": reference, "amount": str(amount)} for reference, amount in rows]

    async def active_global_payable(self, company_id, payable_document_id):
        return await self.session.scalar(select(ConstructionSubcontractPayable).where(
            ConstructionSubcontractPayable.company_id == company_id,
            ConstructionSubcontractPayable.payable_document_id == payable_document_id,
            ConstructionSubcontractPayable.status == "ACTIVE").with_for_update())

    async def global_orders(self, company_id, contract_id):
        rows = await self.session.execute(select(ConstructionMeasurement, ConstructionUnit.code)
            .outerjoin(ConstructionUnit, ConstructionUnit.id == ConstructionMeasurement.unit_id)
            .where(ConstructionMeasurement.company_id == company_id,
                ConstructionMeasurement.global_contract_id == contract_id,
                ConstructionMeasurement.external_accounts_payable_id.is_not(None),
                *scope_conditions(ConstructionMeasurement, self.scope))
            .order_by(ConstructionUnit.code, ConstructionMeasurement.sequence_number, ConstructionMeasurement.code))
        return list(rows.all())

    async def has_contract_activity(self, company_id, contract_id):
        consumed = await self.session.scalar(select(ConstructionSubcontractItem.id).where(
            ConstructionSubcontractItem.company_id == company_id, ConstructionSubcontractItem.contract_id == contract_id,
            ConstructionSubcontractItem.consumed_quantity > 0).limit(1))
        if consumed is not None:
            return True
        measured = await self.session.scalar(select(ConstructionMeasurement.id).where(
            ConstructionMeasurement.company_id == company_id,
            (ConstructionMeasurement.subcontract_id == contract_id) | (ConstructionMeasurement.global_contract_id == contract_id))
            .limit(1))
        if measured is not None:
            return True
        return await self.session.scalar(select(ConstructionSubcontractPayable.id).where(
            ConstructionSubcontractPayable.company_id == company_id,
            ConstructionSubcontractPayable.contract_id == contract_id).limit(1)) is not None
