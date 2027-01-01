from alembic import op
import sqlalchemy as sa


revision = "20270101_0068"
down_revision = "20261231_0067"
branch_labels = None
depends_on = None

table = "construction_measurement_items"
index = "ix_measurement_item_schedule_phase"


def upgrade():
    op.add_column(table, sa.Column("schedule_phase_id", sa.Uuid(), nullable=True), schema="construction")
    op.create_foreign_key("fk_measurement_item_phase", table, "construction_schedule_phases",
                          ["schedule_phase_id"], ["id"], source_schema="construction",
                          referent_schema="construction", ondelete="RESTRICT")
    op.create_index(index, table, ["schedule_phase_id"], schema="construction")


def downgrade():
    op.drop_index(index, table_name=table, schema="construction")
    op.drop_constraint("fk_measurement_item_phase", table, schema="construction", type_="foreignkey")
    op.drop_column(table, "schedule_phase_id", schema="construction")
