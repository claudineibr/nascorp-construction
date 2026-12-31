import logging
from datetime import UTC, date, datetime
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID, uuid4

from app.domain.exceptions import ConstructionDomainError, ConstructionNotFoundError
from app.domain.services.measurement_rounding import allocate_bulletin
from app.infrastructure.database.models.subcontract import ConstructionSubcontract, ConstructionSubcontractItem, ConstructionSubcontractVersion, ConstructionSubcontractConsumption, ConstructionSubcontractDirectBill, ConstructionSubcontractDeduction, ConstructionSubcontractPayable
from app.infrastructure.repository.subcontract_repository import SubcontractRepository

_logger = logging.getLogger(__name__)


def brl(value):
    formatted = f"{money(value):,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return f"R$ {formatted}"


def money(value):
    result = value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if not result.is_finite() or abs(result) >= Decimal("1000000000000"):
        raise ConstructionDomainError(message="O valor do contrato excede a precisão financeira permitida.")
    return result


class SubcontractService:
    def __init__(self, projects):
        self.projects = projects
        self.session = projects.repository.session
        self.repository = SubcontractRepository(self.session, projects.repository.scope)

    @staticmethod
    def fail(message):
        raise ConstructionDomainError(message=message, error_code="CONSTRUCTION_SUBCONTRACT_INVALID")

    async def get(self, company_id, contract_id, lock=False):
        row = await self.repository.get(company_id, contract_id, lock)
        if row is None:
            raise ConstructionNotFoundError(resource_name="o contrato de empreitada")
        return row

    @staticmethod
    def header(row):
        return {"id": row.id, "project_id": row.project_id, "code": row.code, "title": row.title,
            "supplier_person_id": row.supplier_person_id, "valid_from": row.valid_from, "valid_to": row.valid_to,
            "status": row.status, "retention_rate": str(row.retention_rate), "escrow_rate": str(row.escrow_rate),
            "escrow_due_date": row.escrow_due_date, "released_version": row.released_version, "notes": row.notes,
            "payment_term_days": row.payment_term_days,
            "closure_reason": row.closure_reason, "pricing_mode": row.pricing_mode,
            "global_amount": str(row.global_amount) if row.global_amount is not None else None}

    @staticmethod
    def itemized_amounts(balance, reserved):
        remaining, provisional = money(Decimal(balance)), money(Decimal(reserved))
        if not provisional:
            return {"remaining_amount": str(remaining)}
        return {"unmeasured_amount": str(remaining), "provisional_amount": str(provisional),
                "remaining_amount": str(remaining - provisional)}

    @staticmethod
    def unmeasured(items, requested=None):
        requested = requested or {}
        return money(sum(((item.quantity - item.consumed_quantity - requested.get(item.id, 0)) *
            (item.material_unit_price + item.labor_unit_price) for item in items if item.active), Decimal("0")))

    async def reserved(self, row):
        return (await self.repository.global_paid_totals(row.company_id, [row.id])).get(row.id, 0)

    @staticmethod
    def amounts(row, totals, paid):
        if row.pricing_mode == "GLOBAL":
            paid_amount = money(Decimal(paid.get(row.id, 0)))
            return {"total_amount": str(money(row.global_amount)), "paid_amount": str(paid_amount),
                "remaining_amount": str(money(row.global_amount - paid_amount))}
        return {"total_amount": str(money(Decimal(totals.get(row.id, (0, 0))[0]))),
            **SubcontractService.itemized_amounts(totals.get(row.id, (0, 0))[1], paid.get(row.id, 0))}

    @staticmethod
    def measured_amounts(row, totals):
        committed = money(Decimal(totals.get(row.id, 0)))
        return {"total_amount": str(money(row.global_amount)), "committed_amount": str(committed),
            "remaining_amount": str(money(row.global_amount - committed))}

    async def list(self, company_id, project_id, *, for_measurement=False):
        rows = await self.repository.list(company_id, project_id)
        totals = await self.repository.item_totals(company_id, [row.id for row in rows])
        paid = await self.repository.global_paid_totals(company_id, [row.id for row in rows if row.pricing_mode in {"ITEMIZED", "GLOBAL"}])
        measured = await self.repository.measured_totals(company_id, [row.id for row in rows if row.pricing_mode == "MEASURED"])
        options = await self.repository.measurement_options(company_id, project_id) if for_measurement else {}
        return [{**self.header(row), **({"services": options.get(row.id, [])} if for_measurement else {}),
                 **(self.measured_amounts(row, measured) if row.pricing_mode == "MEASURED"
            else self.amounts(row, totals, paid))} for row in rows]

    async def detail(self, company_id, contract_id, version_id=None, unit_id=None):
        row = await self.get(company_id, contract_id)
        usage = {}
        if unit_id is not None:
            unit = await self.projects.get_unit(company_id=company_id, unit_id=unit_id)
            if unit.project_id != row.project_id:
                raise ConstructionNotFoundError(resource_name="a unidade da obra")
            usage = await self.repository.unit_consumption(company_id, contract_id, row.project_id, unit_id)
        items = await self.repository.items(company_id, contract_id)
        posted = await self.repository.posted_phases(company_id, row.project_id, contract_id)
        names = await self.repository.service_template_names(company_id,
            list({item.service_template_id for item in items if item.service_template_id}))
        if version_id is not None:
            version = await self.repository.version_by_id(company_id, contract_id, version_id)
            if version is None:
                raise ConstructionNotFoundError(resource_name="a versão do contrato de empreitada")
            consumed = {str(item.id): item.consumed_quantity for item in items}
            return {**version.sheet, "items": [{**item,
                "unit_consumed_quantity": usage.get(item["id"], "0"),
                "consumed_quantity": str(consumed.get(item["id"], Decimal("0"))),
                "remaining_quantity": str(max(Decimal("0"), Decimal(item["quantity"]) -
                    consumed.get(item["id"], Decimal("0"))))} for item in version.sheet["items"]]}
        paid = await self.repository.global_paid_totals(company_id, [row.id]) if row.pricing_mode in {"ITEMIZED", "GLOBAL"} else {}
        measured = await self.repository.measured_totals(company_id, [row.id]) if row.pricing_mode == "MEASURED" else {}
        bulletins = await self.repository.provisional_bulletins(company_id, row.id) if (
            row.pricing_mode == "ITEMIZED" and paid.get(row.id)) else []
        review = None
        if row.status == "RELEASED" and row.released_version and row.pricing_mode == "ITEMIZED":
            version = await self.repository.version(company_id, contract_id, row.released_version)
            if version:
                review = version.sheet.get("budget_review")
        return {**self.header(row), **({"budget_review": review} if review else {}), **({"provisional_bulletins": bulletins} if bulletins else {}), "items": [{"id": item.id, "sequence_number": item.sequence_number,
            "schedule_phase_id": item.schedule_phase_id, "budget_id": item.budget_id,
            "budget_line_id": item.budget_line_id, "posted_phase_id": posted.get(item.id),
            "product_id": item.product_id, "service_template_id": item.service_template_id,
            "service_template_name": names.get(item.service_template_id),
            "description": item.description, "unit_of_measure": item.unit_of_measure,
            "quantity": str(item.quantity), "material_unit_price": str(item.material_unit_price),
            "unit_consumed_quantity": usage.get(str(item.id), "0"),
            "labor_unit_price": str(item.labor_unit_price), "consumed_quantity": str(item.consumed_quantity),
            "remaining_quantity": str(item.quantity - item.consumed_quantity), "active": item.active}
            for item in sorted(items, key=lambda item: item.sequence_number)],
            **(self.itemized_amounts(self.unmeasured(items), paid.get(row.id, 0)) if row.pricing_mode == "ITEMIZED" else {}),
            **(self.amounts(row, {}, paid) if row.pricing_mode == "GLOBAL" else {}),
            **(self.measured_amounts(row, measured) if row.pricing_mode == "MEASURED" else {})}

    async def save(self, company_id, project_id, request, actor_user_id, contract_id=None, *, authorization=None):
        await self.projects.get_project(company_id=company_id, project_id=project_id)
        await self.session.commit()
        client = self.projects.erp_client
        if client is None:
            self.fail("Configure a conexão com o ERP para validar o fornecedor do contrato.")
        people = await client.list_person_summaries(company_id=company_id, user_id=actor_user_id,
            search=None, page=1, page_size=1, person_id=request.supplier_person_id, business_role="supplier")
        if not any(str(person.get("id")) == str(request.supplier_person_id) for person in people.get("items", [])):
            self.fail("O fornecedor precisa estar ativo na empresa do contrato.")
        product_ids = list({item.product_id for item in request.items if item.product_id})
        if product_ids:
            products = await client.validate_procurement_products(company_id=company_id, user_id=actor_user_id, product_ids=product_ids)
            if {str(product.get("id")) for product in products} != {str(value) for value in product_ids}:
                self.fail("Os produtos do contrato precisam pertencer à empresa.")
        unit_codes = await client.unit_of_measure_codes(company_id, authorization) if authorization and request.items else None
        preserved = set()
        if contract_id and any(data.budget_id for data in request.items):
            await self.get(company_id, contract_id)
            preserved = {item.id for item in await self.repository.items(company_id, contract_id) if item.consumed_quantity}
            await self.session.commit()
        budgets = {data.budget_id for data in request.items if data.budget_id and data.id not in preserved}
        if len(budgets) > 1:
            self.fail("Use a mesma versão vigente do orçamento para os novos vínculos.")
        budget_lines = await client.active_budget_lines(company_id, project_id, next(iter(budgets)), authorization) if budgets else {}
        await self.validate_services(company_id, project_id, request.items)
        await self.repository.lock_code(company_id, project_id, request.code.strip())
        duplicate = await self.repository.by_code(company_id, project_id, request.code.strip())
        if duplicate is not None and duplicate.id != contract_id:
            self.fail("Este código de contrato já existe na obra.")
        if contract_id:
            row = await self.get(company_id, contract_id, True)
            if row.project_id != project_id or row.status in {"CLOSED", "CANCELED"}:
                self.fail("O contrato não pode ser alterado nesta obra ou situação.")
            if (row.pricing_mode == "ITEMIZED" and row.supplier_person_id != request.supplier_person_id
                    and await self.reserved(row)):
                self.fail("O fornecedor não pode mudar enquanto houver abatimentos provisórios.")
            if row.pricing_mode != request.pricing_mode and (
                    row.released_version or await self.repository.has_contract_activity(company_id, row.id)):
                self.fail("A modalidade não pode mudar depois de liberar o contrato.")
            if row.pricing_mode == "MEASURED":
                totals = await self.repository.measured_totals(company_id, [row.id])
                committed = Decimal(totals.get(row.id, 0))
                if committed > 0 and request.pricing_mode != "MEASURED":
                    self.fail("A modalidade não pode mudar depois de lançar serviços.")
                if request.pricing_mode == "MEASURED" and request.global_amount < committed:
                    self.fail(f"O valor total não pode ficar abaixo dos serviços lançados ({brl(committed)}).")
                if row.supplier_person_id != request.supplier_person_id and committed > 0:
                    self.fail("O empreiteiro não pode mudar depois de lançar serviços no contrato.")
            if request.pricing_mode == "GLOBAL" and request.global_amount is not None:
                paid = money(Decimal((await self.repository.global_paid_totals(company_id, [row.id])).get(row.id, 0)))
                if request.global_amount < paid:
                    self.fail(f"O valor total não pode ficar abaixo do que já foi pago em DNFs ({brl(paid)}).")
            if (row.pricing_mode == "GLOBAL" and row.supplier_person_id != request.supplier_person_id
                    and await self.repository.has_contract_activity(company_id, row.id)):
                self.fail("O fornecedor não pode mudar depois de vincular OS ou DNF ao contrato.")
        else:
            row = ConstructionSubcontract(id=uuid4(), company_id=company_id, project_id=project_id,
                code=request.code.strip(), title=request.title.strip(), supplier_person_id=request.supplier_person_id,
                valid_from=request.valid_from, valid_to=request.valid_to)
            self.session.add(row)
            await self.session.flush()
        current = await self.repository.items(company_id, row.id, True)
        by_id = {item.id: item for item in current}
        ids = [item.id for item in request.items if item.id]
        if any(item.consumed_quantity and item.id not in ids for item in current):
            self.fail("Não é possível remover um item já medido.")
        if any(item.id and item.id not in by_id for item in request.items):
            self.fail("Um item informado não pertence a este contrato.")
        if any(item.consumed_quantity > 0 for item in current) and row.supplier_person_id != request.supplier_person_id:
            self.fail("O fornecedor não pode mudar depois de consumir saldo do contrato.")
        phases = {phase.id: phase.status for phase in await self.projects.repository.list_schedule_phases(
            company_id=company_id, project_id=project_id)} if request.items else {}
        supplied_ids = {item.id for item in request.items if item.id}
        for item in current:
            item.active = item.id in supplied_ids
        for sequence, data in enumerate(request.items, 1):
            item = by_id.get(data.id)
            linked = (data.schedule_phase_id, data.budget_id, data.budget_line_id)
            previous = (item.schedule_phase_id, item.budget_id, item.budget_line_id) if item else None
            if item and item.consumed_quantity and previous != linked:
                self.fail(f"Item {sequence}: preserve a etapa e o orçamento do serviço já medido.")
            if data.schedule_phase_id and data.schedule_phase_id not in phases:
                self.fail(f"Item {sequence}: escolha uma etapa desta obra.")
            if not data.material_unit_price and not data.labor_unit_price and not data.confirm_zero_price and (
                not item or item.material_unit_price or item.labor_unit_price
            ):
                self.fail(f"Item {sequence}: informe o preço ou confirme que o serviço não tem cobrança separada.")
            if not item or not item.consumed_quantity:
                if phases and (not data.schedule_phase_id or phases[data.schedule_phase_id] == "cancelled"):
                    self.fail(f"Item {sequence}: selecione uma etapa válida do cronograma.")
                if data.budget_id or data.budget_line_id:
                    line = budget_lines.get(str(data.budget_line_id))
                    if data.budget_id not in budgets or not line or not data.schedule_phase_id or line.get("phase_id") != str(data.schedule_phase_id):
                        self.fail(f"Item {sequence}: o serviço orçado não pertence à etapa escolhida.")
                    if self.unit_key(line["unit"]) != self.unit_key(data.unit_of_measure):
                        self.fail(f"Item {sequence}: use a unidade do orçamento ({line['unit']}).")
            if unit_codes is not None and (item is None or item.unit_of_measure != data.unit_of_measure):
                if data.unit_of_measure not in unit_codes:
                    self.fail(f"Item {sequence}: selecione uma unidade de medida cadastrada no ERP.")
            if item is None:
                item = ConstructionSubcontractItem(id=uuid4(), company_id=company_id, contract_id=row.id,
                    sequence_number=max([value.sequence_number for value in current], default=0) + sequence,
                    consumed_quantity=Decimal("0"))
                self.session.add(item)
            if data.quantity < item.consumed_quantity:
                self.fail("A quantidade contratada não pode ficar abaixo do que já foi medido.")
            if item.consumed_quantity and (item.unit_of_measure != data.unit_of_measure
                    or item.service_template_id != data.service_template_id):
                self.fail("Serviço e unidade de item já medido precisam ser preservados.")
            for field in ("schedule_phase_id", "budget_id", "budget_line_id", "product_id", "service_template_id", "description", "unit_of_measure", "quantity", "material_unit_price", "labor_unit_price"):
                setattr(item, field, getattr(data, field))
            if not item.description.strip() or not item.unit_of_measure.strip():
                self.fail("Descrição e unidade do item são obrigatórias.")
            money(item.quantity * (item.material_unit_price + item.labor_unit_price))
            item.active = True
        if "payment_term_days" in request.model_fields_set:
            row.payment_term_days = request.payment_term_days
        for field in ("code", "title", "supplier_person_id", "valid_from", "valid_to", "retention_rate", "escrow_rate", "escrow_due_date", "notes", "pricing_mode"):
            setattr(row, field, getattr(request, field))
        row.global_amount = request.global_amount if request.pricing_mode in {"GLOBAL", "MEASURED"} else None
        row.code, row.title, row.status = row.code.strip(), row.title.strip(), "DRAFT"
        if not row.code or not row.title:
            self.fail("Código e título do contrato são obrigatórios.")
        await self.session.commit()
        return await self.detail(company_id, row.id)

    @staticmethod
    def unit_key(value):
        return value.strip().upper().replace("²", "2").replace("³", "3")

    async def validate_services(self, company_id, project_id, items):
        service_ids = list(dict.fromkeys(item.service_template_id for item in items if item.service_template_id))
        templates = {}
        for service_id in service_ids:
            templates[service_id] = await self.projects._active_service_template(
                company_id=company_id, service_template_id=service_id)
        project_service_ids = await self.projects.repository.project_service_template_ids(
            company_id=company_id, project_id=project_id)
        if not project_service_ids:
            return
        if any(item.service_template_id is None for item in items):
            _logger.info("construction.subcontract.service_rejected project_id=%s reason=free_text", project_id)
            self.fail("Esta obra tem lista de serviços: escolha o serviço de cada item.")
        for service_id, template in templates.items():
            if service_id not in project_service_ids:
                _logger.info("construction.subcontract.service_rejected project_id=%s service_template_id=%s reason=not_linked",
                    project_id, service_id)
                self.fail(f"O serviço {template.name} não está na lista de serviços da obra.")

    @classmethod
    def review_budget(cls, active, budget_id, lines, reason):
        if not budget_id:
            return None
        totals = {}
        for item in active:
            line_id = str(item["budget_line_id"])
            line = lines.get(line_id)
            price = Decimal(item["material_unit_price"]) + Decimal(item["labor_unit_price"])
            historical = bool(Decimal(item["consumed_quantity"]))
            if not historical and (price or item["budget_line_id"]):
                if not line or item["budget_id"] != budget_id or not item["schedule_phase_id"]:
                    cls.fail(f"Vincule o item {item['sequence_number']} ao orçamento vigente antes de liberar.")
                if line.get("phase_id") != str(item["schedule_phase_id"]):
                    cls.fail(f"Confira a etapa do item {item['sequence_number']} no orçamento vigente.")
                if cls.unit_key(line["unit"]) != cls.unit_key(item["unit_of_measure"]):
                    cls.fail(f"Confira a unidade do item {item['sequence_number']} no orçamento vigente.")
            if line and item["budget_id"] == budget_id:
                totals[line_id] = totals.get(line_id, Decimal(0)) + Decimal(item["quantity"]) * price
        over = [key for key, total in totals.items() if money(total) > money(Decimal(str(lines[key]["total"])))]
        if not over:
            return None
        text = (reason or "").strip()
        if len(text) < 15:
            names = ", ".join(lines[key]["label"][:70] for key in over[:3])
            raise ConstructionDomainError(
                message=f"{len(over)} serviço(s) acima da verba do orçamento. Confira {names}. "
                        "Corrija a planilha ou informe a justificativa para liberar.",
                error_code="CONSTRUCTION_BUDGET_REVIEW_REQUIRED",
            )
        return {"reason": text, "lines": over, "budget_id": str(budget_id)}

    async def release(self, company_id, contract_id, actor_user_id, authorization=None, reason=None):
        row = await self.get(company_id, contract_id, True)
        if row.status != "DRAFT":
            self.fail("Somente uma planilha em preparação pode ser liberada.")
        detail = await self.detail(company_id, contract_id)
        active = [item for item in detail["items"] if item["active"]]
        if row.pricing_mode in {"GLOBAL", "MEASURED"}:
            if not row.global_amount or row.global_amount <= 0:
                self.fail("Informe o valor total do contrato global antes de liberar.")
            active = []
        elif not active or sum((Decimal(item["quantity"]) * (Decimal(item["material_unit_price"]) +
            Decimal(item["labor_unit_price"])) for item in active), Decimal("0")) <= 0:
            self.fail("A planilha precisa conter itens ativos com valor positivo.")
        if detail.get("provisional_amount"):
            bills = await self.repository.direct_bills(company_id, contract_id, True)
            if Decimal(detail["remaining_amount"]) < sum((bill.amount - bill.deducted_amount for bill in bills), Decimal("0")):
                self.fail("O saldo da planilha não cobre os abatimentos provisórios.")
            detail["remaining_amount"] = detail.pop("unmeasured_amount")
            detail.pop("provisional_amount")
            detail.pop("provisional_bulletins", None)
        if active:
            linked = {item["budget_id"] for item in active if item["budget_id"] and not Decimal(item["consumed_quantity"])}
            project = await self.projects.get_project(company_id=company_id, project_id=row.project_id)
            if project.development_type == "CONTRACT_WORK":
                budget_id, lines = await self.projects.erp_client.current_budget(company_id, row.project_id, authorization)
                if linked and not budget_id:
                    self.fail("O orçamento vinculado não está mais vigente. Confira a planilha.")
                review = self.review_budget(active, budget_id, lines, reason)
                if review:
                    detail["budget_review"] = review
                    _logger.info(f"[subcontract] budget_review: company={company_id} contract={contract_id} actor={actor_user_id}")
            elif linked:
                await self.projects.erp_client.active_budget_lines(company_id, row.project_id, next(iter(linked)), authorization)
            phases = {phase.id: phase.status for phase in await self.projects.repository.list_schedule_phases(
                company_id=company_id, project_id=row.project_id)}
            for item in active:
                if phases and not Decimal(item["consumed_quantity"]) and phases.get(item["schedule_phase_id"]) in (None, "cancelled"):
                    self.fail(f"Confira a etapa de {item['description']} antes de liberar.")
        row.released_version += 1
        row.status, row.released_by_user_id = "RELEASED", actor_user_id
        sheet = {**detail, "status": "RELEASED", "released_version": row.released_version,
            "items": [{key: str(value) if key in {"id", "product_id", "service_template_id", "schedule_phase_id", "budget_id", "budget_line_id"} and value else value
            for key, value in item.items() if key != "posted_phase_id"} for item in active]}
        sheet = {key: str(value) if key in {"id", "project_id", "supplier_person_id", "valid_from", "valid_to", "escrow_due_date"} and value else value
            for key, value in sheet.items()}
        self.session.add(ConstructionSubcontractVersion(id=uuid4(), company_id=company_id,
            contract_id=row.id, version_number=row.released_version, sheet=sheet, released_by_user_id=actor_user_id))
        await self.session.commit()
        return await self.detail(company_id, contract_id)

    @classmethod
    def assert_itemized(cls, contract):
        if contract.pricing_mode == "GLOBAL":
            cls.fail("Contrato por valor global não recebe medição por quantidade: vincule a OS sem valor no próprio contrato, na aba Empreitada.")

    async def global_contract(self, company_id, contract_id, lock=False):
        row = await self.get(company_id, contract_id, lock)
        if row.pricing_mode != "GLOBAL":
            self.fail("Este contrato não é por valor global.")
        return row

    async def list_orders(self, company_id, contract_id):
        contract = await self.global_contract(company_id, contract_id)
        rows = await self.repository.global_orders(company_id, contract.id)
        return [{"id": measurement.id, "code": measurement.code, "sequence_number": measurement.sequence_number,
            "status": measurement.status, "due_date": measurement.due_date, "unit_code": unit_code,
            "external_accounts_payable_id": measurement.external_accounts_payable_id} for measurement, unit_code in rows]

    async def link_orders(self, company_id, contract_id, measurement_ids, actor_user_id):
        await self.global_contract(company_id, contract_id)
        self.fail("Selecione as OS ao criar ou vincular o título do contrato global.")

    async def unlink_orders(self, company_id, contract_id, measurement_ids, actor_user_id):
        await self.global_contract(company_id, contract_id)
        self.fail("As OS do contrato global só são liberadas ao cancelar o título no ERP.")

    async def register_global_payable(self, company_id, contract_id, payable_document_id, payload, actor_user_id):
        contract = await self.global_contract(company_id, contract_id, True)
        if contract.status == "CANCELED":
            self.fail("O contrato global está cancelado e não recebe DNF.")
        current = await self.repository.active_global_payable(company_id, payable_document_id)
        if current is not None:
            if current.contract_id != contract.id:
                self.fail("Esta DNF já paga outro contrato global.")
            return
        if contract.status != "RELEASED":
            self.fail("O contrato global precisa estar liberado e sem título vinculado para receber um lançamento.")
        total = money(Decimal(str(payload.get("total_amount") or "0")))
        if total <= 0:
            self.fail("A DNF precisa ter valor positivo.")
        paid = money(Decimal((await self.repository.global_paid_totals(company_id, [contract.id])).get(contract.id, 0)))
        if paid > 0:
            self.fail("O contrato global já tem título vinculado e está fechado para novos lançamentos.")
        if paid + total > contract.global_amount:
            _logger.info("construction.subcontract.global_payable_over_balance contract_id=%s document_id=%s total=%s paid=%s",
                contract.id, payable_document_id, total, paid)
            self.fail(f"A DNF ({brl(total)}) passa do saldo do contrato global ({brl(contract.global_amount - paid)}).")
        self.session.add(ConstructionSubcontractPayable(id=uuid4(), company_id=company_id, contract_id=contract.id,
            payable_document_id=payable_document_id, amount=total, document_snapshot=payload,
            linked_by_user_id=actor_user_id))
        contract.status = "CLOSED"
        contract.closure_reason = "Contrato global encerrado após vínculo do título."
        contract.closed_by_user_id = actor_user_id
        _logger.info(f"[subcontract] closed_after_payable: contract_id={contract.id} document_id={payable_document_id}")

    async def measurement_version(self, company_id, contract, version_id=None):
        if version_id:
            return await self.repository.version_by_id(company_id, contract.id, version_id)
        return await self.repository.version(company_id, contract.id, contract.released_version)

    @staticmethod
    def assert_competence(version, competence_date):
        valid_from = date.fromisoformat(version.sheet["valid_from"])
        valid_to = date.fromisoformat(version.sheet["valid_to"])
        if competence_date is None or not valid_from <= competence_date <= valid_to:
            _logger.info("construction.subcontract.competence_rejected version_id=%s competence_date=%s", version.id, competence_date)
            raise ConstructionDomainError(
                message=f"Informe a competência dentro da vigência do contrato ({valid_from:%d/%m/%Y} a {valid_to:%d/%m/%Y}).",
                error_code="CONSTRUCTION_MEASUREMENT_COMPETENCE_OUT_OF_CONTRACT",
            )

    async def contract_item(self, measurement, contract_item_id, quantity):
        contract = await self.get(measurement.company_id, measurement.subcontract_id)
        if contract.pricing_mode == "MEASURED":
            if contract_item_id is not None or quantity is not None:
                self.fail("No valor global por serviços, informe o serviço e o valor executado.")
            version = await self.measurement_version(measurement.company_id, contract, measurement.subcontract_version_id)
            if contract.status != "RELEASED" or version is None:
                self.fail("Libere o contrato antes de lançar serviços.")
            return version, None
        if not measurement.subcontract_id or quantity is None or quantity <= 0:
            self.fail("Informe contrato, item contratado e quantidade positiva para a medição.")
        self.assert_itemized(contract)
        version = await self.measurement_version(measurement.company_id, contract, measurement.subcontract_version_id)
        if contract.status != "RELEASED" or version is None:
            self.fail("Libere a planilha do contrato antes de medir.")
        snapshot = next((row for row in version.sheet["items"] if row["id"] == str(contract_item_id)), None)
        if snapshot is None:
            self.fail("O item não pertence à planilha liberada deste contrato.")
        self.check_phase(measurement, snapshot)
        if measurement.subcontract_version_id and measurement.subcontract_version_id != version.id:
            self.fail("A medição já usa outra versão da planilha; preserve os termos ou inicie uma nova medição.")
        current = await self.repository.active_item(measurement.company_id, contract.id, contract_item_id)
        if current is None or current.consumed_quantity + quantity > min(current.quantity, Decimal(snapshot["quantity"])):
            self.fail(f"Saldo insuficiente para o item {snapshot['description']}. Confira a quantidade executada.")
        return version, snapshot

    @staticmethod
    def check_phase(measurement, snapshot):
        if snapshot.get("schedule_phase_id") and str(measurement.schedule_phase_id) != snapshot["schedule_phase_id"]:
            raise ConstructionDomainError(message=f"Selecione a etapa contratada para {snapshot['description']}.")

    async def bind_item(self, measurement, item, contract_item_id, quantity, terms=None):
        version, snapshot = terms if terms is not None else await self.contract_item(measurement, contract_item_id, quantity)
        measurement.subcontract_version_id = version.id
        if snapshot is None:
            if not item.service_template_id or item.amount is None or item.amount <= 0:
                self.fail("Escolha a FVS do serviço e informe um valor positivo.")
            return
        item.subcontract_item_id, item.quantity, item.contract_snapshot = contract_item_id, quantity, snapshot
        service_id = snapshot.get("service_template_id")
        expected_service_id = UUID(service_id) if service_id else None
        if item.id and item.service_template_id != expected_service_id:
            self.fail("A ficha do item diverge da linha contratada. Remova o item e inclua a linha correta antes de medir.")
        item.service_template_id = expected_service_id
        item.amount = money(quantity * (Decimal(snapshot["material_unit_price"]) + Decimal(snapshot["labor_unit_price"])))

    async def bind_parent(self, measurement, updates):
        contract_id = updates.get("subcontract_id", measurement.subcontract_id)
        if contract_id != measurement.subcontract_id:
            if await self.repository.measurement_items(measurement.company_id, measurement.id):
                self.fail("Remova os itens ainda não medidos antes de trocar o contrato da medição.")
            measurement.subcontract_version_id = None
        if contract_id is None:
            return None
        contract = await self.get(measurement.company_id, contract_id,
            lock=contract_id != measurement.subcontract_id)
        self.assert_itemized(contract)
        supplier_id = updates.get("supplier_person_id", measurement.supplier_person_id)
        if contract.project_id != measurement.project_id or contract.status != "RELEASED":
            self.fail("Selecione contrato liberado da obra da medição.")
        if supplier_id and supplier_id != contract.supplier_person_id:
            self.fail("O fornecedor da medição precisa corresponder ao contrato.")
        if contract_id != measurement.subcontract_id:
            await self.ensure_measurement_balance(contract)
        updates["supplier_person_id"] = contract.supplier_person_id
        return contract

    async def ensure_measurement_balance(self, contract):
        if contract.pricing_mode == "MEASURED":
            totals = await self.repository.measured_totals(contract.company_id, [contract.id])
            if Decimal(totals.get(contract.id, 0)) >= contract.global_amount:
                self.fail("O contrato não possui saldo disponível para nova medição.")
            return
        items = await self.repository.items(contract.company_id, contract.id)
        reserved = await self.reserved(contract)
        if reserved and self.unmeasured(items) <= reserved:
            self.fail("O saldo financeiro acabou. Confira os boletins com abatimento provisório antes de medir.")
        if not any(item.active and item.quantity > item.consumed_quantity for item in items):
            _logger.info(f"[subcontract.measurement] sem_saldo: company_id={contract.company_id} contract_id={contract.id}")
            self.fail(f"O contrato {contract.code} não possui saldo disponível para nova medição. "
                "Não há quantitativo ativo restante para medir. Revise o contrato e as medições existentes.")

    async def reserve_measured(self, measurement, amount):
        contract = await self.get(measurement.company_id, measurement.subcontract_id, True)
        if contract.pricing_mode != "MEASURED":
            return
        if contract.status != "RELEASED":
            self.fail("Libere o contrato antes de lançar serviços.")
        totals = await self.repository.measured_totals(measurement.company_id, [contract.id], measurement.id)
        available = money(contract.global_amount - Decimal(totals.get(contract.id, 0)))
        if amount > available:
            _logger.info(f"[subcontract] service_over_balance: company_id={measurement.company_id} contract_id={contract.id} measurement_id={measurement.id}")
            self.fail(f"O valor dos serviços ({brl(amount)}) passa do saldo disponível do contrato ({brl(available)}).")
        if measurement.subcontract_version_id is None:
            version = await self.measurement_version(measurement.company_id, contract)
            if version is None:
                self.fail("Libere a versão do contrato antes de lançar serviços.")
            measurement.subcontract_version_id = version.id
        _logger.info(f"[subcontract] services_reserved: company_id={measurement.company_id} contract_id={contract.id} measurement_id={measurement.id} amount={amount}")

    async def financial_amounts(self, measurement, gross):
        version = await self.repository.version_by_id(measurement.company_id, measurement.subcontract_id, measurement.subcontract_version_id)
        if version is None:
            self.fail("Adicione itens da planilha liberada antes de calcular a medição.")
        deductions = await self.repository.deductions(measurement.company_id, measurement.id)
        if version.sheet.get("pricing_mode") == "MEASURED" and any(row.status != "REVERSED" for row in deductions):
            self.fail("Faturamento direto de material exige contrato por planilha de serviços.")
        measurement.direct_billing_amount = sum((row.amount for row in deductions if row.status != "REVERSED"), Decimal("0"))
        invoice = gross - measurement.direct_billing_amount
        measurement.retentions_amount = money(invoice * Decimal(version.sheet["retention_rate"]) / 100)
        measurement.escrow_amount = money(invoice * Decimal(version.sheet["escrow_rate"]) / 100)
        measurement.escrow_due_date = datetime.fromisoformat(version.sheet["escrow_due_date"]).date() if version.sheet.get("escrow_due_date") else None
        net = invoice - measurement.retentions_amount
        if net <= 0 or measurement.escrow_amount >= invoice:
            self.fail("Retenções, caução e faturamento direto precisam deixar valor líquido positivo.")
        return net

    async def consume(self, measurement):
        if not measurement.subcontract_id:
            return
        contract = await self.get(measurement.company_id, measurement.subcontract_id, True)
        if contract.status != "RELEASED":
            self.fail("O contrato precisa estar liberado para aprovar a medição.")
        if measurement.project_id != contract.project_id or measurement.supplier_person_id != contract.supplier_person_id:
            self.fail("Obra e fornecedor da medição precisam corresponder ao contrato.")
        version = await self.repository.version_by_id(measurement.company_id, contract.id, measurement.subcontract_version_id)
        if version is None:
            self.fail("A versão da planilha não pertence a este contrato.")
        self.assert_competence(version, measurement.competence_date)
        if contract.pricing_mode == "MEASURED":
            await self.reserve_measured(measurement, measurement.gross_amount)
            return
        active = await self.repository.consumptions(measurement.company_id, measurement.id)
        if active:
            return
        items = await self.repository.items(measurement.company_id, contract.id, True)
        by_id = {item.id: item for item in items}
        lines = await self.repository.measurement_items(measurement.company_id, measurement.id)
        requested = {}
        for line in lines:
            if line.subcontract_item_id not in by_id or not line.quantity or not line.contract_snapshot:
                self.fail("Todos os itens da medição precisam de vínculo e quantidade contratada.")
            self.check_phase(measurement, line.contract_snapshot)
            service_id = line.contract_snapshot.get("service_template_id")
            if str(line.service_template_id or "") != str(service_id or ""):
                self.fail("A ficha do serviço diverge da linha contratada. Corrija os itens antes de aprovar.")
            requested[line.subcontract_item_id] = requested.get(line.subcontract_item_id, Decimal("0")) + line.quantity
        if not requested:
            self.fail("Adicione itens contratados antes de aprovar a medição.")
        deductions = await self.repository.deductions(measurement.company_id, measurement.id)
        bills = {row.id: row for row in await self.repository.direct_bills(measurement.company_id, contract.id, True)}
        material = sum((money(line.quantity * Decimal(line.contract_snapshot["material_unit_price"])) for line in lines), Decimal("0"))
        if measurement.direct_billing_amount > material:
            self.fail("O desconto de faturamento direto não pode exceder o material previsto nos itens medidos.")
        for deduction in deductions:
            if deduction.status == "REVERSED":
                continue
            bill = bills.get(deduction.direct_bill_id)
            if bill is None or bill.deducted_amount + deduction.amount > bill.amount:
                self.fail("O crédito de faturamento direto mudou ou pertence a outro contrato.")
        for item_id, quantity in requested.items():
            item = by_id[item_id]
            if not item.active or item.consumed_quantity + quantity > item.quantity:
                self.fail(f"Saldo insuficiente para o item {item.description}.")
        reserved = await self.reserved(contract)
        if reserved:
            remaining = self.unmeasured(items, requested)
            credits = sum((bill.amount - bill.deducted_amount for bill in bills.values()), Decimal("0"))
            if remaining < reserved + credits - measurement.direct_billing_amount:
                self.fail(f"Saldo financeiro insuficiente. Detalhe os boletins que já abatem {brl(reserved)} da empreitada.")
        measurement.approval_cycle += 1
        for item_id, quantity in requested.items():
            by_id[item_id].consumed_quantity += quantity
        for deduction in deductions:
            if deduction.status == "DRAFT":
                bills[deduction.direct_bill_id].deducted_amount += deduction.amount
                deduction.status, deduction.posted_at = "POSTED", datetime.now(UTC)
        for line in lines:
            snapshot = line.contract_snapshot
            self.session.add(ConstructionSubcontractConsumption(company_id=measurement.company_id,
                contract_item_id=line.subcontract_item_id, version_id=measurement.subcontract_version_id,
                measurement_id=measurement.id, measurement_item_id=line.id, approval_cycle=measurement.approval_cycle,
                quantity=line.quantity, material_amount=money(line.quantity * Decimal(snapshot["material_unit_price"])),
                labor_amount=money(line.quantity * Decimal(snapshot["labor_unit_price"]))))

    async def reconcile_rounding(self, contract, measurements, total, document_id, user_id):
        if any(
            row.retentions_amount or row.escrow_amount or row.direct_billing_amount
            or row.gross_amount != row.net_amount or row.measured_amount != row.net_amount
            for row in measurements
        ):
            return False
        selected = {row.id: row for row in measurements}
        rows = await self.repository.posted_lines(contract.company_id, contract.id, list(selected))
        lines, before, after = {}, {}, {}
        for item, usage in rows:
            measurement = selected[item.measurement_id]
            snapshot = item.contract_snapshot or {}
            if (
                usage.version_id != measurement.subcontract_version_id or usage.quantity != item.quantity
                or usage.approval_cycle != measurement.approval_cycle or item.id in lines
                or str(item.subcontract_item_id) != snapshot.get("id")
                or not all(snapshot.get(k) is not None for k in ("material_unit_price", "labor_unit_price"))
            ):
                return False
            material = Decimal(snapshot["material_unit_price"])
            labor = Decimal(snapshot["labor_unit_price"])
            if item.amount != money(item.quantity * (material + labor)):
                return False
            lines[item.id] = (measurement.schedule_phase_id, item.subcontract_item_id, item.quantity, material, labor)
            before[measurement.id] = before.get(measurement.id, 0) + item.amount
        if any(before.get(row.id) != row.gross_amount for row in measurements):
            return False
        try:
            split = allocate_bulletin(lines, total)
        except ValueError:
            return False
        for item, usage in rows:
            after[item.measurement_id] = after.get(item.measurement_id, 0) + sum(split[item.id])
        if any(value <= 0 for value in after.values()):
            return False
        at = datetime.now(UTC).isoformat()
        for item, usage in rows:
            material, labor = split[item.id]
            if (material, labor) == (usage.material_amount, usage.labor_amount) and item.amount == material + labor:
                continue
            event = dict(document=str(document_id), actor=str(user_id) if user_id else None, at=at,
                         original=str(item.amount), delta=str(material + labor - item.amount),
                         material=str(usage.material_amount), labor=str(usage.labor_amount))
            item.contract_snapshot = {**item.contract_snapshot, "rounding": event}
            item.amount = material + labor
            usage.material_amount, usage.labor_amount = material, labor
        for row in measurements:
            row.gross_amount = row.net_amount = row.measured_amount = after[row.id]
        _logger.info(f"[subcontract] rounding: company={contract.company_id} contract={contract.id} "
                     f"document={document_id} before={sum(before.values())} after={total} lines={len(lines)}")
        return True

    async def reverse_consumption(self, measurement, actor_user_id=None):
        if not measurement.subcontract_id:
            return
        await self.get(measurement.company_id, measurement.subcontract_id, True)
        items = {item.id: item for item in await self.repository.items(measurement.company_id, measurement.subcontract_id, True)}
        for row in await self.repository.consumptions(measurement.company_id, measurement.id):
            items[row.contract_item_id].consumed_quantity -= row.quantity
            row.status, row.reversed_by_user_id, row.reversed_at = "REVERSED", actor_user_id, datetime.now(UTC)
        bills = {row.id: row for row in await self.repository.direct_bills(measurement.company_id, measurement.subcontract_id, True)}
        for deduction in await self.repository.deductions(measurement.company_id, measurement.id):
            if deduction.status == "POSTED":
                bills[deduction.direct_bill_id].deducted_amount -= deduction.amount
                deduction.status, deduction.reversed_at = "REVERSED", datetime.now(UTC)

    async def register_direct_bill(self, company_id, contract_id, request, actor_user_id):
        contract = await self.get(company_id, contract_id)
        if contract.status != "RELEASED":
            self.fail("O contrato precisa estar liberado para registrar faturamento direto.")
        project_id = contract.project_id
        await self.session.commit()
        snapshot = await self.projects.erp_client.get_direct_billing_document(company_id=company_id,
            project_id=project_id, document_id=request.payable_document_id, user_id=actor_user_id)
        if Decimal(snapshot["amount"]) < request.amount:
            self.fail("O faturamento direto não pode exceder o documento de material validado no ERP.")
        contract = await self.get(company_id, contract_id, True)
        await self.repository.lock_direct_bill_document(company_id, request.payable_document_id)
        if contract.status != "RELEASED":
            self.fail("O contrato mudou de situação durante a validação do documento.")
        reserved = await self.reserved(contract) if contract.pricing_mode == "ITEMIZED" else 0
        if reserved:
            items = await self.repository.items(company_id, contract.id, True)
            bills = await self.repository.direct_bills(company_id, contract.id, True)
            credits = sum((bill.amount - bill.deducted_amount for bill in bills), Decimal("0"))
            if self.unmeasured(items) < reserved + credits + request.amount:
                self.fail("O faturamento direto excede o saldo após os abatimentos provisórios.")
        if await self.repository.active_global_payable(company_id, request.payable_document_id):
            self.fail("Este título já está vinculado a um contrato de empreitada.")
        if await self.repository.direct_bill_by_document(company_id, request.payable_document_id):
            self.fail("Este documento já está vinculado a faturamento direto.")
        bill = ConstructionSubcontractDirectBill(id=uuid4(), company_id=company_id, contract_id=contract.id,
            payable_document_id=request.payable_document_id, amount=request.amount, deducted_amount=Decimal("0"),
            verified_by_user_id=actor_user_id, document_snapshot=snapshot)
        self.session.add(bill)
        await self.session.commit()
        return {"id": bill.id, "amount": str(bill.amount), "snapshot": snapshot}

    async def set_deduction(self, company_id, measurement_id, request):
        measurement = await self.repository.measurement(company_id, measurement_id, True)
        if measurement is None or not measurement.subcontract_id or measurement.status not in {"draft", "rejected"}:
            self.fail("Selecione medição contratual ainda editável.")
        await self.get(company_id, measurement.subcontract_id, True)
        bills = {row.id: row for row in await self.repository.direct_bills(company_id, measurement.subcontract_id, True)}
        bill = bills.get(request.direct_bill_id)
        if bill is None or request.amount > bill.amount - bill.deducted_amount:
            self.fail("Crédito de faturamento direto insuficiente ou de outro contrato.")
        rows = await self.repository.deductions(company_id, measurement_id)
        row = next((value for value in rows if value.direct_bill_id == request.direct_bill_id), None)
        if row is None:
            row = ConstructionSubcontractDeduction(company_id=company_id, measurement_id=measurement_id,
                direct_bill_id=bill.id, amount=request.amount, status="DRAFT")
            self.session.add(row)
        else:
            row.amount, row.status = request.amount, "DRAFT"
        await self.session.flush()
        await self.projects._sync_measurement_amounts_from_items(measurement=measurement)
        await self.session.commit()
        return {"id": row.id, "amount": str(row.amount), "status": row.status}

    async def request_reversal(self, company_id, measurement_id, reason, actor_user_id):
        measurement = await self.repository.measurement(company_id, measurement_id, True)
        if measurement is None or not measurement.subcontract_id or measurement.status != "approved":
            self.fail("Somente medição contratual aprovada e sem pagamento pode solicitar estorno.")
        if measurement.reversal_pending:
            event = await self.projects.event_repository.latest_measurement_event(company_id, measurement_id) if self.projects.event_repository else None
            if event is not None and event.payload.get("operation") == "reverse" and event.status == "dead_letter":
                event.payload = {**event.payload, "user_id": str(actor_user_id)}
                event.status, event.retry_count, event.last_error, event.next_attempt_at = "pending", 0, None, None
                await self.session.commit()
            return {"id": measurement.id, "reversal_pending": True}
        if measurement.external_accounts_payable_shared:
            _logger.info("construction.subcontract.reversal_refused reason=shared_payable measurement_id=%s", measurement.id)
            self.fail("A medição está vinculada a uma DNF do contrato e não permite remoção manual das OS nem estorno por esta tela. Confira o documento e seus pagamentos no Contas a Pagar antes de corrigir o lançamento.")
        if measurement.external_accounts_payable_id is None:
            await self.reverse_consumption(measurement, actor_user_id)
            measurement.status, measurement.rejection_reason = "rejected", reason.strip()
            measurement.rejected_by_user_id, measurement.rejected_at = actor_user_id, datetime.now(UTC)
            await self.session.commit()
            _logger.info("construction.subcontract.reversal_local measurement_id=%s user_id=%s", measurement.id, actor_user_id)
            return {"id": measurement.id, "reversal_pending": False}
        if self.projects.event_repository is None:
            self.fail("O estorno exige fila persistente disponível.")
        event = self.projects._build_measurement_approved_event(measurement=measurement,
            analytic_cost_center_id=None, actor_user_id=actor_user_id)
        event.payload["operation"] = "reverse"
        event.payload["reason"] = reason.strip()
        measurement.reversal_pending = True
        await self.projects.event_repository.add_outbox_event(event)
        await self.session.commit()
        return {"id": measurement.id, "reversal_pending": True}

    async def remove_direct_bill(self, company_id, contract_id, bill_id):
        await self.get(company_id, contract_id, True)
        bills = {row.id: row for row in await self.repository.direct_bills(company_id, contract_id, True)}
        bill = bills.get(bill_id)
        if bill is None:
            raise ConstructionNotFoundError(resource_name="o faturamento direto")
        if bill.deducted_amount or await self.repository.bill_has_open_deductions(company_id, bill_id):
            self.fail("Estorne os descontos e remova os vínculos em preparação antes de desvincular o documento.")
        bill.status = "REMOVED"
        await self.session.commit()

    async def remove_deduction(self, company_id, measurement_id, deduction_id):
        measurement = await self.repository.measurement(company_id, measurement_id, True)
        if measurement is None or measurement.status not in {"draft", "rejected"}:
            self.fail("Somente descontos de medição ainda editável podem ser removidos.")
        rows = await self.repository.deductions(company_id, measurement_id)
        row = next((value for value in rows if value.id == deduction_id), None)
        if row is None or row.status == "POSTED":
            self.fail("Desconto não encontrado ou já consumido.")
        row.status = "REVERSED"
        row.reversed_at = datetime.now(UTC)
        await self.projects._sync_measurement_amounts_from_items(measurement=measurement)
        await self.session.commit()

    async def close(self, company_id, contract_id, reason, actor_user_id, cancel=False):
        row = await self.get(company_id, contract_id, True)
        if row.status in {"CLOSED", "CANCELED"}:
            self.fail("Este contrato já está encerrado.")
        items = await self.repository.items(company_id, contract_id, True)
        if cancel and row.pricing_mode == "MEASURED" and Decimal((await self.repository.measured_totals(company_id, [row.id])).get(row.id, 0)) > 0:
            self.fail("Remova os serviços lançados antes de cancelar o contrato; use encerramento para preservar o histórico.")
        if cancel and row.pricing_mode == "GLOBAL" and await self.repository.has_contract_activity(company_id, contract_id):
            self.fail("Tire as OS e as DNFs do contrato global antes de cancelá-lo; use encerramento para parar de vincular OS.")
        if cancel and row.pricing_mode == "ITEMIZED" and await self.reserved(row):
            self.fail("Confira os abatimentos provisórios antes de cancelar esta empreitada.")
        if cancel and any(item.consumed_quantity > 0 for item in items):
            self.fail("Estorne as medições antes de cancelar o contrato; use encerramento para eliminar apenas o saldo.")
        row.status, row.closure_reason, row.closed_by_user_id = "CANCELED" if cancel else "CLOSED", reason.strip(), actor_user_id
        await self.session.commit()
        return await self.detail(company_id, contract_id)

    async def reopen(self, company_id, contract_id):
        row = await self.get(company_id, contract_id, True)
        if row.status != "CLOSED" or not row.released_version:
            self.fail("Somente contrato encerrado com planilha liberada pode ser reaberto.")
        if row.pricing_mode == "GLOBAL" and (await self.repository.global_paid_totals(company_id, [row.id])).get(row.id, 0) > 0:
            self.fail("Cancele o título no ERP para liberar as OS e o contrato global para novos lançamentos.")
        row.status = "RELEASED"
        await self.session.commit()
        return await self.detail(company_id, contract_id)
