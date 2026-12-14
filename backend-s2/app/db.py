"""数据库连接。整个应用只有这里知道地址。"""
import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

DEFAULT_URL = "postgresql+psycopg://notes:notes@localhost:5433/notes"


def database_url() -> str:
    return os.getenv("DATABASE_URL", DEFAULT_URL)


# engine 是连接池，一个进程一个；pool_pre_ping 让数据库重启后坏掉的连接被换掉
engine = create_engine(database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_session() -> Iterator[Session]:
    """每个请求一个 Session。出错时 with 会关闭它，没提交的改动自动回滚。"""
    with SessionLocal() as session:
        yield session
