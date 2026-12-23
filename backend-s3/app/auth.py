"""密码哈希、令牌、以及“这个请求是谁”。

没有新增依赖：哈希用标准库的 scrypt, 令牌用 secrets。
"""
import base64
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import AuthSession, User

SESSION_DAYS = int(os.getenv("SESSION_DAYS", "7"))

# scrypt 参数：N=2**14, r=8, p=1，约 16MB 内存、几十毫秒。故意慢，让撞库变贵。
_N, _R, _P = 2**14, 8, 1


def hash_password(password: str) -> str:
    """格式: scrypt$N$r$p$盐$哈希。参数写在里面，以后调高了旧密码仍能验证。"""
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P)
    b64 = lambda b: base64.b64encode(b).decode()  # noqa: E731
    return f"scrypt${_N}${_R}${_P}${b64(salt)}${b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, digest = stored.split("$")
        if scheme != "scrypt":
            return False
        expected = base64.b64decode(digest)
        actual = hashlib.scrypt(
            password.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=len(expected)
        )
    except ValueError:  # 格式不对（比如迁移里 legacy 用户的 '!'）一律当作不匹配
        return False
    return hmac.compare_digest(actual, expected)  # 恒定时间比较，不因前几位对了就更快返回


# 用户不存在时也算一次哈希，这样“用户不存在”和“密码错”耗时接近，不泄露用户名是否存在
_DUMMY = hash_password("dummy-password-for-timing")


def spend_time_like_a_check(password: str) -> None:
    verify_password(password, _DUMMY)


def new_token() -> str:
    return secrets.token_urlsafe(32)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)


_bearer = HTTPBearer(auto_error=False)  # auto_error=False：缺少头时由我们返回统一的 401；/docs 里会出现 Authorize 按钮


def _unauthorized() -> HTTPException:
    return HTTPException(401, "not authenticated", headers={"WWW-Authenticate": "Bearer"})


def current_session(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
) -> tuple[User, str]:
    """返回 (用户, 令牌哈希)。令牌不存在、已过期、用户已删，都是同一个 401。"""
    if creds is None:
        raise _unauthorized()
    h = token_hash(creds.credentials)
    row = session.execute(
        select(User)
        .join(AuthSession, AuthSession.user_id == User.id)
        .where(AuthSession.token_hash == h, AuthSession.expires_at > func.now())
    ).scalar_one_or_none()
    # 读完身份就结束这个事务，否则路由里的 `with session.begin()` 会报“事务已经开始”
    session.commit()
    if row is None:
        raise _unauthorized()
    return row, h


def current_user(auth: tuple[User, str] = Depends(current_session)) -> User:
    return auth[0]
