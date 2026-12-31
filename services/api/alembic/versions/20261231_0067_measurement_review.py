from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB


revision = "20261231_0067"
down_revision = "20261230_0066"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("construction_measurements", sa.Column("execution_review", JSONB(), nullable=True), schema="construction")
    op.add_column("construction_subcontracts", sa.Column("payment_term_days", sa.Integer(), nullable=True), schema="construction")
    op.create_check_constraint("ck_subcontract_payment_term", "construction_subcontracts",
                               "payment_term_days BETWEEN 0 AND 3650", schema="construction")


def downgrade():
    op.drop_constraint("ck_subcontract_payment_term", "construction_subcontracts", schema="construction")
    op.drop_column("construction_subcontracts", "payment_term_days", schema="construction")
    op.drop_column("construction_measurements", "execution_review", schema="construction")
