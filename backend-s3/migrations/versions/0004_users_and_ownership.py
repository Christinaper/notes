"""加 users 和 sessions，进度和打卡都归属某个用户。

已有的数据归给一个叫 legacy 的占位用户（密码哈希是 '!'，永远登不进去）。
downgrade 会丢掉 users 和 sessions；如果不同用户有同名的进度条目，只保留 user_id 最小的那份。

Revision ID: 0004
Revises: 0003
"""
import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), sa.Identity(), primary_key=True),
        sa.Column("username", sa.Text(), nullable=False, unique=True),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_table(
        "sessions",
        sa.Column("token_hash", sa.Text(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE", name="fk_sessions_user_id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_sessions_user_id", "sessions", ["user_id"])

    # 先加可空的列，把旧数据归给 legacy，再改成 NOT NULL
    op.add_column("progress", sa.Column("user_id", sa.Integer(), nullable=True))
    op.add_column("checkins", sa.Column("user_id", sa.Integer(), nullable=True))
    op.execute(
        "INSERT INTO users (username, password_hash) "
        "SELECT 'legacy', '!' WHERE EXISTS (SELECT 1 FROM progress) OR EXISTS (SELECT 1 FROM checkins)"
    )
    op.execute("UPDATE progress SET user_id = (SELECT id FROM users WHERE username = 'legacy')")
    op.execute("UPDATE checkins SET user_id = (SELECT id FROM users WHERE username = 'legacy')")
    op.alter_column("progress", "user_id", nullable=False)
    op.alter_column("checkins", "user_id", nullable=False)
    op.create_foreign_key("fk_progress_user_id", "progress", "users", ["user_id"], ["id"], ondelete="CASCADE")
    op.create_foreign_key("fk_checkins_user_id", "checkins", "users", ["user_id"], ["id"], ondelete="CASCADE")

    op.drop_constraint("progress_pkey", "progress", type_="primary")
    op.create_primary_key("progress_pkey", "progress", ["user_id", "id"])

    op.drop_index("ix_checkins_created_at_id", table_name="checkins")
    op.create_index("ix_checkins_user_created_at_id", "checkins", ["user_id", "created_at", "id"])


def downgrade() -> None:
    op.drop_index("ix_checkins_user_created_at_id", table_name="checkins")
    op.create_index("ix_checkins_created_at_id", "checkins", ["created_at", "id"])

    op.execute("DELETE FROM progress a USING progress b WHERE a.id = b.id AND a.user_id > b.user_id")
    op.drop_constraint("progress_pkey", "progress", type_="primary")
    op.create_primary_key("progress_pkey", "progress", ["id"])

    op.drop_constraint("fk_checkins_user_id", "checkins", type_="foreignkey")
    op.drop_constraint("fk_progress_user_id", "progress", type_="foreignkey")
    op.drop_column("checkins", "user_id")
    op.drop_column("progress", "user_id")
    op.drop_index("ix_sessions_user_id", table_name="sessions")
    op.drop_table("sessions")
    op.drop_table("users")
