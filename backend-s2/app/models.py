"""表长什么样。改这里之后要写一条迁移，数据库才会跟着变。"""
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Identity, Index, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Progress(Base):
    __tablename__ = "progress"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    done: Mapped[bool]


class Checkin(Base):
    __tablename__ = "checkins"
    __table_args__ = (
        CheckConstraint("energy BETWEEN 1 AND 5", name="ck_checkins_energy"),
        Index("ix_checkins_created_at_id", "created_at", "id"),
    )

    id: Mapped[int] = mapped_column(Identity(), primary_key=True)
    energy: Mapped[int]
    note: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
