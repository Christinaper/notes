"""S3：在 S2 的基础上加登录，并让每个人只能看到自己的数据。

接口形状不变，变的只有两件事：
1. 除 /health 和 /auth/register、/auth/login 外，都要带 `Authorization: Bearer <token>`
2. 每条查询都带 user_id 条件。归属检查在查询里，不是查完再比较。
"""
import os
from datetime import datetime

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import (
    current_session,
    current_user,
    expiry,
    hash_password,
    new_token,
    spend_time_like_a_check,
    token_hash,
    verify_password,
)
from app.db import get_session
from app.models import AuthSession, Checkin, Progress, User
from app.schemas import (
    CheckinCreate,
    CheckinOut,
    Credentials,
    ProgressOut,
    ProgressUpdate,
    StatusOut,
    TokenOut,
    UserOut,
)

app = FastAPI()


@app.get("/health")
def health():
    return {"status": "ok"}


# ---- 认证 ----


@app.post("/auth/register", status_code=201, response_model=UserOut)
def register(data: Credentials, session: Session = Depends(get_session)):
    if os.getenv("REGISTRATION_OPEN", "1") == "0":
        raise HTTPException(403, "registration is closed")
    user = User(username=data.username, password_hash=hash_password(data.password))
    try:
        with session.begin():
            session.add(user)
            session.flush()
    except IntegrityError:  # users.username 的唯一约束；由数据库判断，两个请求同时注册也不会都成功
        raise HTTPException(409, "username already taken") from None
    return user


@app.post("/auth/login", response_model=TokenOut)
def login(data: Credentials, session: Session = Depends(get_session)):
    user = session.scalars(select(User).where(User.username == data.username)).first()
    session.commit()  # 同 auth.current_session：读完就结束事务
    if user is None:
        spend_time_like_a_check(data.password)
    if user is None or not verify_password(data.password, user.password_hash):
        # 用户不存在和密码错，返回一模一样的东西
        raise HTTPException(401, "wrong username or password")
    token = new_token()
    expires_at = expiry()
    with session.begin():
        session.execute(delete(AuthSession).where(AuthSession.user_id == user.id, AuthSession.expires_at < func.now()))
        session.add(AuthSession(token_hash=token_hash(token), user_id=user.id, expires_at=expires_at))
    return TokenOut(token=token, expires_at=expires_at)  # 令牌只在这里出现一次，库里只有它的哈希


@app.post("/auth/logout", status_code=204)
def logout(auth=Depends(current_session), session: Session = Depends(get_session)):
    with session.begin():
        session.execute(delete(AuthSession).where(AuthSession.token_hash == auth[1]))
    return Response(status_code=204)


@app.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user


# ---- 业务接口：和 S2 相比，多了 user，每条查询多了 user_id ----


@app.get("/progress", response_model=list[ProgressOut])
def list_progress(user: User = Depends(current_user), session: Session = Depends(get_session)):
    return session.scalars(select(Progress).where(Progress.user_id == user.id).order_by(Progress.id)).all()


@app.put("/progress/{item_id}", response_model=ProgressOut)
def put_progress(
    item_id: str,
    data: ProgressUpdate,
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
):
    stmt = insert(Progress).values(user_id=user.id, id=item_id, done=data.done)
    stmt = stmt.on_conflict_do_update(index_elements=[Progress.user_id, Progress.id], set_={"done": stmt.excluded.done})
    with session.begin():
        session.execute(stmt)
    return ProgressOut(id=item_id, done=data.done)


@app.post("/checkins", status_code=201, response_model=CheckinOut)
def create_checkin(
    data: CheckinCreate,
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
):
    with session.begin():
        checkin = Checkin(user_id=user.id, energy=data.energy, note=data.note)
        session.add(checkin)
        session.flush()
        for item_id in data.completed:
            # where 里带 user_id：别人的条目对你来说就是“不存在”，所以是 404 而不是 403（不确认它存在）
            found = session.execute(
                update(Progress)
                .where(Progress.user_id == user.id, Progress.id == item_id)
                .values(done=True)
                .returning(Progress.id)
            ).first()
            if found is None:
                raise HTTPException(404, f"progress item not found: {item_id}")
        session.refresh(checkin)
    return checkin


@app.get("/checkins", response_model=list[CheckinOut])
def list_checkins(
    since: datetime | None = None,
    limit: int = Query(20, ge=1, le=100),
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
):
    stmt = (
        select(Checkin)
        .where(Checkin.user_id == user.id)
        .order_by(Checkin.created_at.desc(), Checkin.id.desc())
        .limit(limit)
    )
    if since is not None:
        stmt = stmt.where(Checkin.created_at >= since)
    return session.scalars(stmt).all()


@app.get("/status", response_model=StatusOut)
def status(user: User = Depends(current_user), session: Session = Depends(get_session)):
    total, done = session.execute(
        select(func.count(), func.count().filter(Progress.done)).select_from(Progress).where(Progress.user_id == user.id)
    ).one()
    latest = session.scalars(
        select(Checkin).where(Checkin.user_id == user.id).order_by(Checkin.id.desc()).limit(1)
    ).first()
    return {"done": done, "total": total, "latest_checkin": latest}
