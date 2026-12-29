from alembic import op
import sqlalchemy as sa

revision = "20261229_0064"
down_revision = "20261124_0063"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE construction.construction_subcontracts ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ")


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT EXISTS (SELECT 1 FROM construction.construction_subcontracts WHERE deleted_at IS NOT NULL)")):
        raise RuntimeError("Restaure os contratos excluídos antes de remover a coluna.")
    op.drop_column("construction_subcontracts", "deleted_at", schema="construction")
