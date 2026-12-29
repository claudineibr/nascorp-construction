from alembic import op
import sqlalchemy as sa

revision = "20261229_0065"
down_revision = "20261229_0064"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "construction_project_responsibles",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("company_id", sa.Uuid(), nullable=False),
        sa.Column(
            "project_id",
            sa.Uuid(),
            sa.ForeignKey("construction.construction_projects.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("person_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("created_by_user_id", sa.Uuid()),
        sa.Column("removed_at", sa.DateTime(timezone=True)),
        sa.Column("removed_by_user_id", sa.Uuid()),
        schema="construction",
    )
    for column in ("company_id", "project_id", "person_id"):
        op.create_index(
            f"ix_construction_construction_project_responsibles_{column}",
            "construction_project_responsibles",
            [column],
            schema="construction",
        )
    op.create_index(
        "uq_construction_project_responsible_active",
        "construction_project_responsibles",
        ["project_id", "person_id"],
        unique=True,
        postgresql_where=sa.text("removed_at IS NULL"),
        schema="construction",
    )


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT EXISTS (SELECT 1 FROM construction.construction_project_responsibles)")):
        raise RuntimeError("Preserve o histórico de responsáveis das obras antes de reverter.")
    op.drop_table("construction_project_responsibles", schema="construction")
