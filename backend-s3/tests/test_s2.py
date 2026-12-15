"""S2 新增：事务、数据库约束、迁移。"""
from datetime import datetime, timezone

import pytest
from alembic import command
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def test_checkin_marks_items_done(client):
    client.put("/progress/python", json={"done": False})
    r = client.post("/checkins", json={"energy": 3, "note": "n", "completed": ["python"]})
    assert r.status_code == 201
    assert client.get("/progress").json() == [{"id": "python", "done": True}]


def test_checkin_rolls_back_as_a_whole(client):
    client.put("/progress/python", json={"done": False})
    r = client.post("/checkins", json={"energy": 3, "note": "n", "completed": ["python", "nope"]})
    assert r.status_code == 404
    # 第一个条目已经 UPDATE 过、打卡已经 INSERT 过，但都没提交
    assert client.get("/progress").json() == [{"id": "python", "done": False}]
    assert client.get("/checkins").json() == []


def test_list_checkins_newest_first_and_limited(client):
    for note in ["a", "b", "c"]:
        client.post("/checkins", json={"energy": 3, "note": note})
    assert [c["note"] for c in client.get("/checkins?limit=2").json()] == ["c", "b"]


def test_created_at_has_timezone(client):
    body = client.post("/checkins", json={"energy": 3, "note": ""}).json()
    assert datetime.fromisoformat(body["created_at"]).tzinfo is not None


def test_database_rejects_bad_energy_without_the_api(db):
    with pytest.raises(IntegrityError), db.begin() as conn:
        conn.execute(text("INSERT INTO checkins (energy, note) VALUES (9, '')"))


def test_migrations_go_down_and_up(db, alembic_config):
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")
    command.check(alembic_config)  # models.py 和迁移结果不一致就报错


def test_0002_keeps_old_timestamps_as_utc(db, alembic_config):
    command.downgrade(alembic_config, "0001")
    with db.begin() as conn:
        conn.execute(text("INSERT INTO checkins (energy, note, created_at) VALUES (3, 'old', '2026-12-01 10:00:00')"))
    # 故意把数据库会话时区设成非 UTC，检查迁移不受它影响
    name = db.url.database
    with db.begin() as conn:
        conn.execute(text(f"ALTER DATABASE \"{name}\" SET timezone TO 'Asia/Shanghai'"))
    try:
        command.upgrade(alembic_config, "head")
        with db.connect() as conn:
            value = conn.scalar(text("SELECT created_at FROM checkins WHERE note = 'old'"))
        assert value == datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc)
    finally:
        with db.begin() as conn:
            conn.execute(text(f'ALTER DATABASE "{name}" RESET timezone'))
