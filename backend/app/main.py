"""S1:让 tests/test_api.py 里的测试全部变绿。

约定:
- 数据库地址从环境变量 DATABASE_URL 读取,在模块被导入时读取。形如 sqlite:///./notes.db
  (测试会给每个用例一个临时数据库,所以不要把路径写死)。
- 先用标准库 sqlite3 做,S2 再换成 SQLAlchemy + PostgreSQL。
"""
from fastapi import FastAPI
from pydantic import BaseModel, Field
from datetime import datetime, timezone

app = FastAPI()
next_id = 1
checkin_items = []

# TODO: 一个一个让测试变绿,从 test_health 开始。
@app.get("/health")
def health():
  return { "status": "ok" }

progress_items = {}

@app.get("/progress")
def progress():
  return [
    {"id": item_id, **item}
    for item_id, item in progress_items.items()
  ]

# @app.put("/progress/{item_id}")
# def put_progress(item_id: str, data: dict):
#   progress_items[item_id] = data
#   return {"id": item_id, **data}

class ProgressUpdate(BaseModel):
  done: bool

@app.put("/progress/{item_id}")
def put_progress(item_id: str, data: ProgressUpdate):
  progress_items[item_id] = data.model_dump()
  return {"id": item_id, **data.model_dump()}

class CheckinCreate(BaseModel):
  # energy: list
  energy: int = Field(ge=1, le=5)
  note: str

@app.post("/checkins", status_code=201)
def checkins(data: CheckinCreate):
  global next_id

  checkin_id = next_id
  next_id += 1
  created_at = datetime.now(timezone.utc).isoformat()
  # print(data.model_dump())
  # return {**data.model_dump()}
  # print("生成的 checkin:", {
  #   "id": checkin_id,
  #   **data.model_dump(),
  #   "created_at": created_at
  # })
  checkin = {
    "id": checkin_id,
    **data.model_dump(),
    "created_at": created_at
  } 
  checkin_items.append(checkin)

  return checkin

@app.get("/status")
def status():
  done = sum(
    1 for item in progress_items.values()
    if item["done"]
  )

  total = len(progress_items)

  latest_checkin = checkin_items[-1] if checkin_items else None
  return {
    "done": done,
    "total": total,
    "latest_checkin": latest_checkin  
  }

