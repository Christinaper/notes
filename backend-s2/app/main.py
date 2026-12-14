"""S2：接口和 S1 一样，存储换成 SQLAlchemy + PostgreSQL。

建表不在这里做了：表结构归 migrations/ 管（alembic upgrade head）。
"""
from datetime import datetime

from fastapi import Depends, FastAPI, HTTPException, Query
from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import Checkin, Progress
from app.schemas import CheckinCreate, CheckinOut, ProgressOut, ProgressUpdate, StatusOut

app = FastAPI()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/progress", response_model=list[ProgressOut])
def list_progress(session: Session = Depends(get_session)):
    return session.scalars(select(Progress).order_by(Progress.id)).all()


@app.put("/progress/{item_id}", response_model=ProgressOut)
def put_progress(item_id: str, data: ProgressUpdate, session: Session = Depends(get_session)):
    # 幂等靠这一条语句：没有就插入，有就改成同样的值。
    # “先查再决定插入还是更新”在两个请求同时到达时会撞主键。
    stmt = insert(Progress).values(id=item_id, done=data.done)
    stmt = stmt.on_conflict_do_update(index_elements=[Progress.id], set_={"done": stmt.excluded.done})
    with session.begin():
        session.execute(stmt)
    return ProgressOut(id=item_id, done=data.done)


@app.post("/checkins", status_code=201, response_model=CheckinOut)
def create_checkin(data: CheckinCreate, session: Session = Depends(get_session)):
    # 一个事务：打卡记录和“标记完成”要么都写入，要么都不写。
    # with 块正常结束就 COMMIT，抛异常就 ROLLBACK。
    with session.begin():
        checkin = Checkin(energy=data.energy, note=data.note)
        session.add(checkin)
        session.flush()  # 已经发出 INSERT，但还没提交
        for item_id in data.completed:
            found = session.execute(
                update(Progress).where(Progress.id == item_id).values(done=True).returning(Progress.id)
            ).first()
            if found is None:
                raise HTTPException(404, f"progress item not found: {item_id}")
        session.refresh(checkin)  # 取回数据库生成的 id 和 created_at
    return checkin


@app.get("/checkins", response_model=list[CheckinOut])
def list_checkins(
    since: datetime | None = None,
    limit: int = Query(20, ge=1, le=100),
    session: Session = Depends(get_session),
):
    # 按时间倒序；ix_checkins_created_at_id 就是为这条查询建的
    stmt = select(Checkin).order_by(Checkin.created_at.desc(), Checkin.id.desc()).limit(limit)
    if since is not None:
        stmt = stmt.where(Checkin.created_at >= since)
    return session.scalars(stmt).all()


@app.get("/status", response_model=StatusOut)
def status(session: Session = Depends(get_session)):
    total, done = session.execute(
        select(func.count(), func.count().filter(Progress.done)).select_from(Progress)
    ).one()
    latest = session.scalars(select(Checkin).order_by(Checkin.id.desc()).limit(1)).first()
    return {"done": done, "total": total, "latest_checkin": latest}
