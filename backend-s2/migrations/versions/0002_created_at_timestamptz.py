"""created_at 改成带时区的类型，默认值改为 now()。已有数据保留。

Revision ID: 0002
Revises: 0001
"""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        "checkins",
        "created_at",
        type_=sa.DateTime(timezone=True),
        server_default=sa.text("now()"),
        # 旧值是“没写时区的 UTC”。不写这句，PostgreSQL 会按会话时区理解，整体偏移
        postgresql_using="created_at AT TIME ZONE 'UTC'",
    )


def downgrade() -> None:
    op.alter_column(
        "checkins",
        "created_at",
        type_=sa.DateTime(timezone=False),
        server_default=sa.text("(now() AT TIME ZONE 'utc')"),
        postgresql_using="created_at AT TIME ZONE 'UTC'",
    )
