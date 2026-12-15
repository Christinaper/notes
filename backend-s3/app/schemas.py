"""请求和响应的形状（Pydantic）。和 models.py 分开：接口和表可以各自变化。"""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProgressUpdate(BaseModel):
    done: bool


class ProgressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    done: bool


class CheckinCreate(BaseModel):
    energy: int = Field(ge=1, le=5)
    note: str
    # 这次打卡顺手完成的条目；默认为空，所以 S1 的请求原样可用
    completed: list[str] = []


class CheckinOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    energy: int
    note: str
    created_at: datetime


class StatusOut(BaseModel):
    done: int
    total: int
    latest_checkin: CheckinOut | None


class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_]+$")
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def lower(cls, v: str) -> str:
        return v.lower()  # Alice 和 alice 是同一个人


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str


class TokenOut(BaseModel):
    token: str
    expires_at: datetime
