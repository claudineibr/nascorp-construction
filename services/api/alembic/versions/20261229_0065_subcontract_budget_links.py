from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = "20261229_0065"
down_revision = "20261229_0064"
branch_labels = None
depends_on = None

table = "construction_subcontract_items"
schema = "construction"


def upgrade():
    op.add_column(table, sa.Column("schedule_phase_id", UUID(as_uuid=True),
        sa.ForeignKey("construction.construction_schedule_phases.id", name="fk_subcontract_item_phase")), schema=schema)
    op.create_index("ix_subcontract_item_phase", table, ["schedule_phase_id"], schema=schema)
    op.add_column(table, sa.Column("budget_id", UUID(as_uuid=True)), schema=schema)
    op.add_column(table, sa.Column("budget_line_id", UUID(as_uuid=True)), schema=schema)
    op.create_check_constraint("ck_subcontract_budget_pair", table,
        "(budget_id IS NULL AND budget_line_id IS NULL) OR (budget_id IS NOT NULL AND budget_line_id IS NOT NULL AND schedule_phase_id IS NOT NULL)", schema=schema)


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT EXISTS (SELECT 1 FROM construction.construction_subcontract_items WHERE schedule_phase_id IS NOT NULL)")):
        raise RuntimeError("Existem contratos com etapas vinculadas. Preserve os vínculos antes de reverter.")
    op.drop_constraint("ck_subcontract_budget_pair", table, schema=schema)
    op.drop_index("ix_subcontract_item_phase", table_name=table, schema=schema)
    for column in ("budget_line_id", "budget_id", "schedule_phase_id"):
        op.drop_column(table, column, schema=schema)
