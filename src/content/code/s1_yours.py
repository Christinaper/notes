"""S1:让 tests/test_api.py 里的测试全部变绿。

约定:
- 数据库地址从环境变量 DATABASE_URL 读取,在模块被导入时读取。形如 sqlite:///./notes.db
  (测试会给每个用例一个临时数据库,所以不要把路径写死)。
- 先用标准库 sqlite3 做,S2 再换成 SQLAlchemy + PostgreSQL。
"""
import os
import sqlite3
from datetime import datetime, timezone

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./notes.db")
DATABASE_PATH = DATABASE_URL.removeprefix("sqlite:///")

def init_db():
  conn = sqlite3.connect(DATABASE_PATH)

  conn.execute("""
    CREATE TABLE IF NOT EXISTS progress (
      id TEXT PRIMARY KEY,
      done INTEGER NOT NULL
    )
  """)

  conn.execute("""
    CREATE TABLE IF NOT EXISTS checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      energy INTEGER NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  """)

  conn.commit()
  conn.close()


init_db()

# TODO: 一个一个让测试变绿,从 test_health 开始。
@app.get("/health")
def health():
  return { "status": "ok" }

progress_items = {}

@app.get("/progress")
def progress():
  conn = sqlite3.connect(DATABASE_PATH)
  conn.row_factory = sqlite3.Row

  rows = conn.execute(
    "SELECT id, done FROM progress"
  ).fetchall()

  conn.close()

  return [
    {"id": row["id"], "done": bool(row["done"])}
    for row in rows
  ]

class ProgressUpdate(BaseModel):
  done: bool

@app.put("/progress/{item_id}")
def put_progress(item_id: str, data: ProgressUpdate):
  conn = sqlite3.connect(DATABASE_PATH)
  conn.execute(
    """
    INSERT INTO progress (id, done)
    VALUES (?, ?)
    ON CONFLICT(id) DO UPDATE SET done = excluded.done
    """,
    (item_id, data.done)
  )

  conn.commit()
  conn.close()

  return {"id": item_id, **data.model_dump()}

class CheckinCreate(BaseModel):
  energy: int = Field(ge=1, le=5)
  note: str

@app.post("/checkins", status_code=201)
def checkins(data: CheckinCreate):
  conn = sqlite3.connect(DATABASE_PATH)
  conn.row_factory = sqlite3.Row

  cursor = conn.execute(
    """
    INSERT INTO checkins (energy, note)
    VALUES (?, ?)
    """,
    (data.energy, data.note)
  )

  checkin_id = cursor.lastrowid

  row = conn.execute(
    "SELECT * FROM checkins WHERE id = ?",
    (checkin_id,)
  ).fetchone()

  conn.commit()
  conn.close()

  return dict(row)

@app.get("/status")
def status():
  conn = sqlite3.connect(DATABASE_PATH)
  conn.row_factory = sqlite3.Row

  progress_row = conn.execute(
    """
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(done), 0) AS done
    FROM progress
    """
  ).fetchone()

  latest_row = conn.execute("""
    SELECT id, energy, note, created_at
    FROM checkins
    ORDER BY id DESC
    LIMIT 1
  """).fetchone()

  conn.close()

  latest_checkin = dict(latest_row) if latest_row else None

  return {
    "done": progress_row["done"],
    "total": progress_row["total"],
    "latest_checkin": latest_checkin
  }
