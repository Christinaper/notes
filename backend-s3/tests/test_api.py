"""S1 的 10 个用例，断言一字未改；只是现在 client 是已登录的。全绿 = 加了登录后对外行为没变。"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from tests.conftest import sign_in


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_progress_starts_empty(client):
    r = client.get("/progress")
    assert r.status_code == 200
    assert r.json() == []


def test_put_progress_creates_item(client):
    r = client.put("/progress/python", json={"done": True})
    assert r.status_code == 200
    assert r.json() == {"id": "python", "done": True}
    assert client.get("/progress").json() == [{"id": "python", "done": True}]


def test_put_progress_is_idempotent_and_updates(client):
    client.put("/progress/python", json={"done": True})
    client.put("/progress/python", json={"done": True})  # 重复做同一件事,结果不变
    client.put("/progress/python", json={"done": False})  # 再改回去
    assert client.get("/progress").json() == [{"id": "python", "done": False}]


def test_put_progress_rejects_bad_body(client):
    assert client.put("/progress/python", json={"done": "maybe"}).status_code == 422
    assert client.put("/progress/python", json={}).status_code == 422


def test_checkin_is_created(client):
    r = client.post("/checkins", json={"energy": 3, "note": "写了第一个测试"})
    assert r.status_code == 201
    body = r.json()
    assert isinstance(body["id"], int)
    assert body["energy"] == 3
    assert body["note"] == "写了第一个测试"
    assert isinstance(body["created_at"], str)


@pytest.mark.parametrize("energy", [0, 6])
def test_checkin_energy_must_be_1_to_5(client, energy):
    assert client.post("/checkins", json={"energy": energy, "note": ""}).status_code == 422


def test_status_summarises(client):
    assert client.get("/status").json() == {"done": 0, "total": 0, "latest_checkin": None}
    client.put("/progress/python", json={"done": True})
    client.put("/progress/fastapi", json={"done": False})
    client.post("/checkins", json={"energy": 2, "note": "a"})
    client.post("/checkins", json={"energy": 4, "note": "b"})
    s = client.get("/status").json()
    assert s["done"] == 1 and s["total"] == 2
    assert s["latest_checkin"]["energy"] == 4  # 最新的一条


def test_data_survives_restart(db):
    with TestClient(app) as c:
        token = sign_in(c, "alice")
        c.put("/progress/python", json={"done": True})
        c.post("/checkins", json={"energy": 3, "note": "x"})
    db.dispose()  # 模拟重启：丢掉所有连接，数据在数据库进程里
    with TestClient(app) as c:
        c.headers["Authorization"] = f"Bearer {token}"  # 同一个令牌：登录状态也在数据库里，不在进程里
        assert c.get("/progress").json() == [{"id": "python", "done": True}]
        assert c.get("/status").json()["latest_checkin"]["note"] == "x"
