"""测试用一个单独的库 notes_test，表由迁移建出来，每个用例前清空。"""
import os
from pathlib import Path

TEST_URL = os.getenv("TEST_DATABASE_URL", "postgresql+psycopg://notes:notes@localhost:5433/notes_test")
os.environ["DATABASE_URL"] = TEST_URL  # 必须在 import app 之前

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url, text

from app.db import engine
from app.main import app

ROOT = Path(__file__).resolve().parents[1]


def _ensure_database() -> None:
    url = make_url(TEST_URL)
    # 测试会清空表，库名不以 _test 结尾就拒绝运行
    if not url.database.endswith("_test"):
        raise RuntimeError(f"拒绝在非测试库上运行: {url.database}")
    admin = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        exists = conn.scalar(text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": url.database})
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    admin.dispose()


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    _ensure_database()
    return Config(str(ROOT / "alembic.ini"))


@pytest.fixture()
def db(alembic_config):
    command.upgrade(alembic_config, "head")
    with engine.begin() as conn:
        conn.execute(text("TRUNCATE progress, checkins, sessions, users RESTART IDENTITY CASCADE"))
    yield engine
    engine.dispose()


PASSWORD = "correct horse battery"


def sign_in(c: TestClient, username: str) -> str:
    """注册、登录，把令牌放进这个客户端的默认请求头。返回令牌。"""
    assert c.post("/auth/register", json={"username": username, "password": PASSWORD}).status_code == 201
    token = c.post("/auth/login", json={"username": username, "password": PASSWORD}).json()["token"]
    c.headers["Authorization"] = f"Bearer {token}"
    return token


@pytest.fixture()
def anon(db):
    """没登录的客户端。"""
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def client(db):
    """已用 alice 登录的客户端。S1、S2 的测试原样用它，所以它们现在也在验证“登录后一切照旧”。"""
    with TestClient(app) as c:
        sign_in(c, "alice")
        yield c


@pytest.fixture()
def bob(db):
    """另一个用户，用来验证 alice 和 bob 互相看不到对方。"""
    with TestClient(app) as c:
        sign_in(c, "bob")
        yield c
