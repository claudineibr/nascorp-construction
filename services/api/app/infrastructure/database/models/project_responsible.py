from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, Index, func, select, text
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import column_property, mapped_column

from app.infrastructure.database.base import Base, CONSTRUCTION_SCHEMA
from app.infrastructure.database.models.construction import ConstructionProject


class ConstructionProjectResponsible(Base):
    __tablename__ = "construction_project_responsibles"
    __table_args__ = (
        Index(
            "uq_construction_project_responsible_active",
            "project_id",
            "person_id",
            unique=True,
            postgresql_where=text("removed_at IS NULL"),
        ),
        {"schema": CONSTRUCTION_SCHEMA},
    )

    id = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = mapped_column(UUID(as_uuid=True), nullable=False, index=True)
    project_id = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(f"{CONSTRUCTION_SCHEMA}.construction_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    person_id = mapped_column(UUID(as_uuid=True), nullable=False, index=True)
    created_at = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    created_by_user_id = mapped_column(UUID(as_uuid=True), nullable=True)
    removed_at = mapped_column(DateTime(timezone=True), nullable=True)
    removed_by_user_id = mapped_column(UUID(as_uuid=True), nullable=True)


ConstructionProject.responsible_person_ids = column_property(
    select(
        func.coalesce(
            func.array_agg(ConstructionProjectResponsible.person_id, type_=ARRAY(UUID(as_uuid=True))),
            text("ARRAY[]::uuid[]"),
            type_=ARRAY(UUID(as_uuid=True)),
        )
    )
    .where(
        ConstructionProjectResponsible.project_id == ConstructionProject.id,
        ConstructionProjectResponsible.company_id == ConstructionProject.company_id,
        ConstructionProjectResponsible.removed_at.is_(None),
    )
    .correlate_except(ConstructionProjectResponsible)
    .scalar_subquery()
)
