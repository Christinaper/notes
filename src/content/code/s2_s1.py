"""S1:FastAPI + sqlite3。

约定:数据库地址从环境变量 DATABASE_URL 读取,在模块被导入时读取。
形如 sqlite:///./notes.db。
"""
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from pydantic import BaseModel, Field

DB_PATH = os.environ.get("DATABASE_URL", "sqlite:///./notes.db").removeprefix("sqlite:///")

app = FastAPI()


@contextmanager
def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        with conn:  # 正常结束就 commit,抛异常就 rollback
            yield conn
    finally:
        conn.close()  # with conn 不会关闭连接,要自己关


def init_db() -> None:
    with db() as conn:
        conn.execute(
            "create table if not exists progress ("
            "id text primary key, done integer not null)"
        )
        conn.execute(
            "create table if not exists checkins ("
            "id integer primary key autoincrement, "
            "energy integer not null, note text not null, created_at text not null)"
        )


init_db()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/progress")
def progress():
    with db() as conn:
        rows = conn.execute("select id, done from progress order by id").fetchall()
    return [{"id": r["id"], "done": bool(r["done"])} for r in rows]


class ProgressUpdate(BaseModel):
    done: bool


@app.put("/progress/{item_id}")
def put_progress(item_id: str, data: ProgressUpdate):
    with db() as conn:
        conn.execute(
            "insert into progress (id, done) values (?, ?) "
            "on conflict(id) do update set done = excluded.done",
            (item_id, int(data.done)),
        )
    return {"id": item_id, "done": data.done}


class CheckinCreate(BaseModel):
    energy: int = Field(ge=1, le=5)
    note: str = Field(max_length=500)


@app.post("/checkins", status_code=201)
def create_checkin(data: CheckinCreate):
    created_at = datetime.now(timezone.utc).isoformat()
    with db() as conn:
        cur = conn.execute(
            "insert into checkins (energy, note, created_at) values (?, ?, ?)",
            (data.energy, data.note, created_at),
        )
    return {"id": cur.lastrowid, **data.model_dump(), "created_at": created_at}


@app.get("/status")
def status():
    with db() as conn:
        total, done = conn.execute(
            "select count(*), coalesce(sum(done), 0) from progress"
        ).fetchone()
        last = conn.execute(
            "select id, energy, note, created_at from checkins order by id desc limit 1"
        ).fetchone()
    return {"done": done, "total": total, "latest_checkin": dict(last) if last else None}
