from decimal import Decimal
import re

from app.domain.exceptions import ConstructionInvalidValueError


def unit_share(item, count, index):
    total = Decimal(item["quantity"])
    piece = re.fullmatch(r"(un|und|unid|unidade|pç|pc)\.?", item["unit_of_measure"].strip(), re.I)
    scale = 1 if piece and total == int(total) else 100000000
    parts, rest = divmod(int(total * scale), count)
    return Decimal(parts + int(index < rest)) / scale


def display(value):
    return format(value.normalize(), "f").replace(".", ",")


def item_warnings(items, phase, previous, usage, units, unit_id):
    warnings = []
    previous_items = {key: code for key, _, _, code in previous if key}
    previous_services = {template or label.strip().casefold(): code for _, template, label, code in previous}
    if any(not item.start_date or not item.end_date for item in items):
        raise ConstructionInvalidValueError(message="Informe início e término da execução em todos os serviços em Itens e FVS.")
    if any(o.status == "open" for item in items for o in item.occurrences):
        raise ConstructionInvalidValueError(message="Resolva as ocorrências abertas em Itens e FVS antes de prosseguir.")
    if phase.status == "cancelled":
        raise ConstructionInvalidValueError(message="A etapa foi cancelada. Selecione uma etapa válida.")
    if any((phase.planned_start_date and item.start_date < phase.planned_start_date)
           or (phase.planned_end_date and item.end_date > phase.planned_end_date) for item in items):
        start = phase.planned_start_date.strftime("%d/%m/%Y") if phase.planned_start_date else None
        end = phase.planned_end_date.strftime("%d/%m/%Y") if phase.planned_end_date else None
        period = f"de {start} a {end}" if start and end else f"a partir de {start}" if start else f"até {end}"
        warnings.append(f"Há execução fora do período planejado para a etapa ({period}).")
    for item in items:
        key = item.subcontract_item_id
        name = item.description[:80]
        prior = previous_items.get(key) if key else previous_services.get(
            item.service_template_id or item.description.strip().casefold())
        if prior:
            warnings.append(f"{name} já consta em {prior} nesta unidade. Confira se é uma continuação.")
        if key and item.contract_snapshot and unit_id in units:
            share = unit_share(item.contract_snapshot, len(units), units.index(unit_id))
            consumed = Decimal(usage.get(str(key), "0"))
            if consumed + item.quantity > share:
                unit = item.contract_snapshot["unit_of_measure"]
                warnings.append(f"{name} · referência por unidade {display(share)} {unit}, "
                                f"já medido {display(consumed)}, agora {display(item.quantity)}.")
    return warnings


def validate_review(measurement, warnings, reason, approving):
    current = measurement.execution_review or {}
    if not warnings:
        measurement.execution_review = None
        return
    if approving and current.get("warnings") == warnings and current.get("reason"):
        return
    text = (reason or "").strip()
    if len(text) < 15:
        raise ConstructionInvalidValueError(
            message=" ".join(warnings[:5]) + " Corrija o lançamento ou justifique a exceção (mínimo de 15 caracteres).",
            error_code="CONSTRUCTION_MEASUREMENT_REVIEW_REQUIRED",
        )
    measurement.execution_review = {"warnings": warnings, "reason": text}


def group_services_by_phase(measurement, items):
    groups = {}
    for item in items:
        phase_id = item.schedule_phase_id or measurement.schedule_phase_id
        if not phase_id:
            raise ConstructionInvalidValueError(
                message=f"Informe a etapa de {item.description[:80]} em Itens e FVS ou defina a etapa padrão da OS.",
                error_code="CONSTRUCTION_MEASUREMENT_PHASE_REQUIRED",
            )
        groups.setdefault(phase_id, []).append(item)
    return groups


async def review_execution(projects, measurement, items, reason, approving):
    project = await projects.get_project(company_id=measurement.company_id, project_id=measurement.project_id)
    if project.development_type != "CONTRACT_WORK":
        return
    from app.domain.services.subcontract_service import SubcontractService

    repository = SubcontractService(projects).repository
    groups = group_services_by_phase(measurement, items)
    phases = {row.id: row for row in await projects.repository.list_schedule_phases(
        company_id=measurement.company_id, project_id=measurement.project_id
    )}
    if groups.keys() - phases.keys():
        raise ConstructionInvalidValueError(message="A etapa não pertence à obra.")
    previous = await repository.previous_services(measurement)
    usage, units = {}, []
    if measurement.subcontract_id:
        usage = await repository.unit_consumption(
            measurement.company_id, measurement.subcontract_id, measurement.project_id, measurement.unit_id)
        rows = await projects.repository.list_units(company_id=measurement.company_id, project_id=measurement.project_id)
        units = [row.id for row in sorted(rows, key=lambda row: [
            int(s) if s.isdigit() else s.casefold() for s in re.split(r"(\d+)", row.code)
        ])]
    warnings = []
    for phase_id, services in groups.items():
        phase = phases[phase_id]
        messages = item_warnings(services, phase, previous, usage, units, measurement.unit_id)
        warnings.extend(f"{phase.name} · {message}" if len(groups) > 1 else message for message in messages)
    template_ids = {item.service_template_id for item in items if item.service_template_id}
    if not measurement.subcontract_id:
        descriptions = {item.description.strip().lower() for item in items if item.description.strip()}
        matches = await repository.matching_contracts(measurement, template_ids, descriptions)
        contracts = sorted({code for _, code in matches})
        if contracts:
            warnings.append(f"Há serviço da planilha de {', '.join(contracts)}. Esta OS não baixa o saldo do contrato.")
    validate_review(measurement, warnings, reason, approving)
