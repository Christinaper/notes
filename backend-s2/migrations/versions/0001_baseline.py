"""基线：照搬 S1 的两张表。

created_at 故意和 S1 一样：存 UTC 时间，但不带时区标记。0002 再改。

Revision ID: 0001
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "progress",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("done", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "checkins",
        sa.Column("id", sa.Integer(), sa.Identity(), primary_key=True),
        sa.Column("energy", sa.Integer(), nullable=False),
        sa.Column("note", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=False),
            nullable=False,
            server_default=sa.text("(now() AT TIME ZONE 'utc')"),
        ),
    )


def downgrade() -> None:
    op.drop_table("checkins")
    op.drop_table("progress")
