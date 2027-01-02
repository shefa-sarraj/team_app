"""Request and response shapes.

Field names are camelCase on the wire (dueDate, createdAt), as in the Express
API, and snake_case in Python. The rules match backend/src/validations:
title and assignee are trimmed and can't be blank, progress is a whole
number from 0 to 100, and unknown fields are ignored.
"""

from datetime import datetime
from typing import Annotated, Any, Generic, TypeVar

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
    field_serializer,
    model_validator,
)
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

from app.models import Priority, Status

NonBlank = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Progress = Annotated[int, Field(strict=True, ge=0, le=100)]
# Lowercased so the same address always finds the same account.
Email = Annotated[EmailStr, AfterValidator(str.lower)]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class TaskCreate(CamelModel):
    title: NonBlank
    assignee: NonBlank
    description: str = ""
    due_date: str = ""
    priority: Priority = Priority.MEDIUM
    status: Status = Status.TODO
    progress: Progress = 0


class TaskUpdate(CamelModel):
    """Every field is optional; only the ones sent are changed.

    Leaving a field out is fine, but sending it as null is rejected, as it is
    by the Express API: none of these columns can be empty.
    """

    title: NonBlank | None = None
    assignee: NonBlank | None = None
    description: str | None = None
    due_date: str | None = None
    priority: Priority | None = None
    status: Status | None = None
    progress: Progress | None = None

    @model_validator(mode="after")
    def _reject_nulls(self) -> "TaskUpdate":
        for name in self.model_fields_set:
            if getattr(self, name) is None:
                raise PydanticCustomError("null_field", f"{to_camel(name)} can't be null")
        return self


class TaskOut(CamelModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)

    id: str
    title: str
    description: str
    assignee: str
    priority: Priority
    due_date: str
    progress: int
    status: Status
    created_at: datetime
    updated_at: datetime

    @field_serializer("created_at", "updated_at")
    def _iso_utc(self, value: datetime) -> str:
        # Same format as Prisma's JSON output: 2026-12-28T13:53:53.042Z
        return value.strftime("%Y-%m-%dT%H:%M:%S.") + f"{value.microsecond // 1000:03d}Z"


class RegisterIn(CamelModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    email: Email
    # Not stripped: spaces are allowed in passwords.
    password: Annotated[str, StringConstraints(min_length=8, max_length=128)]


class LoginIn(CamelModel):
    email: Email
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class UserOut(CamelModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)

    id: str
    name: str
    email: str
    is_demo: bool


class AuthOut(CamelModel):
    token: str
    user: UserOut


class DeletedTask(BaseModel):
    id: str


class HealthStatus(BaseModel):
    status: str


DataT = TypeVar("DataT")


class Envelope(BaseModel, Generic[DataT]):
    """Every response, success or failure: { success, data, message }."""

    success: bool
    data: DataT | None
    message: str | None


def success(data: Any) -> dict[str, Any]:
    return {"success": True, "data": data, "message": None}


def failure(message: str) -> dict[str, Any]:
    return {"success": False, "data": None, "message": message}
