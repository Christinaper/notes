"""表长什么样。改这里之后要写一条迁移，数据库才会跟着变。"""
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Identity, Index, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
    username: Mapped[str] = mapped_column(Text, unique=True)
    password_hash: Mapped[str] = mapped_column(Text)  # 只存哈希，格式见 app/auth.py
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AuthSession(Base):
    """一次登录。表里存的是令牌的 SHA-256，不是令牌本身：库泄露了也不能直接拿去用。"""

    __tablename__ = "sessions"

    token_hash: Mapped[str] = mapped_column(Text, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE", name="fk_sessions_user_id"), index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Progress(Base):
    __tablename__ = "progress"

    # 主键是 (user_id, id)：每个人各有一份自己的 "python" 条目
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE", name="fk_progress_user_id"), primary_key=True
    )
    id: Mapped[str] = mapped_column(Text, primary_key=True)
    done: Mapped[bool]


class Checkin(Base):
    __tablename__ = "checkins"
    __table_args__ = (
        CheckConstraint("energy BETWEEN 1 AND 5", name="ck_checkins_energy"),
        Index("ix_checkins_user_created_at_id", "user_id", "created_at", "id"),
    )

    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE", name="fk_checkins_user_id"))
    energy: Mapped[int]
    note: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
