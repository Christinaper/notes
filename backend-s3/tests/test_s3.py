"""S3 新增：注册登录、令牌、按用户隔离、迁移里的旧数据、命令行。"""
from datetime import datetime, timezone

import pytest
from alembic import command
from sqlalchemy import text

import cli
from app.auth import hash_password, verify_password
from tests.conftest import PASSWORD, sign_in


# ---- 密码 ----

def test_password_hash_is_salted_and_verifies():
    a, b = hash_password("hunter2hunter2"), hash_password("hunter2hunter2")
    assert a != b  # 盐不同，同一个密码哈希也不同
    assert "hunter2" not in a
    assert verify_password("hunter2hunter2", a)
    assert not verify_password("hunter2hunter3", a)
    assert not verify_password("anything", "!")  # 迁移里 legacy 用户的占位值永远验不过


def test_database_stores_no_plaintext_password_or_token(anon, db):
    anon.post("/auth/register", json={"username": "alice", "password": PASSWORD})
    token = anon.post("/auth/login", json={"username": "alice", "password": PASSWORD}).json()["token"]
    with db.connect() as conn:
        stored = conn.scalar(text("SELECT password_hash FROM users")) + conn.scalar(text("SELECT token_hash FROM sessions"))
    assert PASSWORD not in stored and token not in stored


# ---- 注册和登录 ----

def test_register_and_login_and_me(anon):
    r = anon.post("/auth/register", json={"username": "Alice", "password": PASSWORD})
    assert r.status_code == 201 and r.json()["username"] == "alice"  # 用户名统一小写
    assert "password" not in r.text and "hash" not in r.text
    token = anon.post("/auth/login", json={"username": "alice", "password": PASSWORD}).json()["token"]
    me = anon.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200 and me.json()["username"] == "alice"


def test_duplicate_username_is_409(anon):
    body = {"username": "alice", "password": PASSWORD}
    assert anon.post("/auth/register", json=body).status_code == 201
    assert anon.post("/auth/register", json={**body, "username": "ALICE"}).status_code == 409


@pytest.mark.parametrize("body", [
    {"username": "al", "password": PASSWORD},               # 太短
    {"username": "a b c", "password": PASSWORD},             # 非法字符
    {"username": "alice", "password": "short"},              # 密码太短
])
def test_register_rejects_bad_input(anon, body):
    assert anon.post("/auth/register", json=body).status_code == 422


def test_wrong_password_and_unknown_user_look_the_same(anon):
    anon.post("/auth/register", json={"username": "alice", "password": PASSWORD})
    wrong = anon.post("/auth/login", json={"username": "alice", "password": "not the password"})
    ghost = anon.post("/auth/login", json={"username": "nobody", "password": "not the password"})
    assert wrong.status_code == ghost.status_code == 401
    assert wrong.json() == ghost.json()  # 不泄露“这个用户名存在”


def test_registration_can_be_closed(anon, monkeypatch):
    monkeypatch.setenv("REGISTRATION_OPEN", "0")
    assert anon.post("/auth/register", json={"username": "alice", "password": PASSWORD}).status_code == 403


# ---- 令牌 ----

@pytest.mark.parametrize("path", ["/progress", "/checkins", "/status", "/auth/me"])
def test_endpoints_need_a_token(anon, path):
    r = anon.get(path)
    assert r.status_code == 401 and r.headers["www-authenticate"] == "Bearer"


def test_garbage_token_is_401(anon):
    assert anon.get("/progress", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_health_stays_public(anon):
    assert anon.get("/health").status_code == 200


def test_logout_invalidates_the_token(client):
    assert client.get("/progress").status_code == 200
    assert client.post("/auth/logout").status_code == 204
    assert client.get("/progress").status_code == 401


def test_expired_session_is_rejected(client, db):
    with db.begin() as conn:
        conn.execute(text("UPDATE sessions SET expires_at = now() - interval '1 second'"))
    assert client.get("/progress").status_code == 401


def test_two_logins_are_independent(anon):
    anon.post("/auth/register", json={"username": "alice", "password": PASSWORD})
    login = lambda: anon.post("/auth/login", json={"username": "alice", "password": PASSWORD}).json()["token"]  # noqa: E731
    t1, t2 = login(), login()
    assert t1 != t2
    anon.post("/auth/logout", headers={"Authorization": f"Bearer {t1}"})
    assert anon.get("/auth/me", headers={"Authorization": f"Bearer {t2}"}).status_code == 200


# ---- 别人的数据访问不到 ----

def test_users_do_not_see_each_others_progress(client, bob):
    client.put("/progress/python", json={"done": True})
    assert bob.get("/progress").json() == []
    bob.put("/progress/python", json={"done": False})  # 同名条目，各管各的
    assert client.get("/progress").json() == [{"id": "python", "done": True}]
    assert bob.get("/progress").json() == [{"id": "python", "done": False}]


def test_users_do_not_see_each_others_checkins_or_status(client, bob):
    client.put("/progress/python", json={"done": True})
    client.post("/checkins", json={"energy": 5, "note": "alice only"})
    assert bob.get("/checkins").json() == []
    assert bob.get("/status").json() == {"done": 0, "total": 0, "latest_checkin": None}
    assert client.get("/status").json()["latest_checkin"]["note"] == "alice only"


def test_cannot_complete_someone_elses_item(client, bob):
    client.put("/progress/secret", json={"done": False})
    r = bob.post("/checkins", json={"energy": 3, "note": "x", "completed": ["secret"]})
    assert r.status_code == 404  # 对 bob 来说它不存在；不是 403，因为不该确认它存在
    assert client.get("/progress").json() == [{"id": "secret", "done": False}]
    assert bob.get("/checkins").json() == []  # 整个事务都回滚了


# ---- 迁移 ----

def test_0004_gives_old_rows_to_the_legacy_user(db, alembic_config):
    command.downgrade(alembic_config, "0003")
    with db.begin() as conn:
        conn.execute(text("INSERT INTO progress (id, done) VALUES ('python', true)"))
        conn.execute(text("INSERT INTO checkins (energy, note) VALUES (3, 'old')"))
    command.upgrade(alembic_config, "head")
    with db.connect() as conn:
        owners = conn.execute(text(
            "SELECT u.username FROM progress p JOIN users u ON u.id = p.user_id "
            "UNION ALL SELECT u.username FROM checkins c JOIN users u ON u.id = c.user_id"
        )).scalars().all()
    assert owners == ["legacy", "legacy"]  # 旧数据没丢，也没有无主的行


def test_0004_creates_no_legacy_user_when_tables_are_empty(db, alembic_config):
    command.downgrade(alembic_config, "0003")
    command.upgrade(alembic_config, "head")
    with db.connect() as conn:
        assert conn.scalar(text("SELECT count(*) FROM users")) == 0


# ---- 命令行 ----

@pytest.fixture()
def run(anon, tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("NOTES_PASSWORD", PASSWORD)
    token_file = tmp_path / "cfg" / "token"

    def _run(*argv):
        code = cli.main(list(argv), client=anon, token_file=token_file)
        return code, capsys.readouterr()

    _run.token_file = token_file
    return _run


def test_cli_full_flow(run):
    assert run("register", "alice")[0] == 0
    code, out = run("login", "alice")
    assert code == 0 and run.token_file.exists()
    assert oct(run.token_file.stat().st_mode & 0o777) == "0o600"  # 令牌文件只有自己能读
    assert run("whoami")[1].out.strip() == "alice"
    assert run("progress", "python", "done")[0] == 0
    assert "[x] python" in run("progress")[1].out
    assert run("checkin", "4", "-n", "hello", "-c", "python")[0] == 0
    assert run("status")[1].out.startswith("完成 1/1")
    assert run("logout")[0] == 0 and not run.token_file.exists()


def test_cli_without_login_says_so(run):
    code, out = run("status")
    assert code == 1 and "login" in out.err


def test_cli_expired_token_says_so(run, db):
    run("register", "alice"); run("login", "alice")
    with db.begin() as conn:
        conn.execute(text("UPDATE sessions SET expires_at = now() - interval '1 minute'"))
    code, out = run("whoami")
    assert code == 1 and "login" in out.err


def test_cli_wrong_password(run, monkeypatch):
    run("register", "alice")
    monkeypatch.setenv("NOTES_PASSWORD", "wrong password!")
    code, out = run("login", "alice")
    assert code == 1 and "401" in out.err and not run.token_file.exists()
