"""energy 范围由数据库兜底；给按时间查询打卡加索引。

Revision ID: 0003
Revises: 0002
"""
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_check_constraint("ck_checkins_energy", "checkins", "energy BETWEEN 1 AND 5")
    op.create_index("ix_checkins_created_at_id", "checkins", ["created_at", "id"])


def downgrade() -> None:
    op.drop_index("ix_checkins_created_at_id", table_name="checkins")
    op.drop_constraint("ck_checkins_energy", "checkins", type_="check")
