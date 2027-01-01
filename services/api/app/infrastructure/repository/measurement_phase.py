from sqlalchemy import and_, func, or_, select

from app.infrastructure.database.models import ConstructionMeasurement, ConstructionMeasurementItem
from app.infrastructure.repository._project_scope_filters import scope_conditions


def matches_phase(company_id, schedule_phase_id, scope):
    item = ConstructionMeasurementItem
    services = select(item.id).where(
        item.company_id == company_id, item.deleted_at.is_(None),
        item.measurement_id == ConstructionMeasurement.id, *scope_conditions(item, scope),
    ).correlate(ConstructionMeasurement)
    return or_(
        services.where(func.coalesce(item.schedule_phase_id, ConstructionMeasurement.schedule_phase_id) == schedule_phase_id).exists(),
        and_(ConstructionMeasurement.schedule_phase_id == schedule_phase_id, ~services.exists()),
    )
