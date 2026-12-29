"""The Task table.

It maps the exact table the Prisma schema creates (backend/prisma), with its
camelCase column names and the "Priority" and "Status" enum types, so the
Express and FastAPI backends can share one database.
"""

import enum
import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, Enum, Integer, Text
from sqlalchemy.dialects.postgresql import TIMESTAMP
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Priority(enum.StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class Status(enum.StrEnum):
    TODO = "todo"
    IN_PROGRESS = "in-progress"
    DONE = "done"


def _values(enum_class: type[enum.Enum]) -> list[str]:
    return [member.value for member in enum_class]


def utc_now() -> datetime:
    """Current UTC time, naive and cut to milliseconds like TIMESTAMP(3)."""
    now = datetime.now(UTC).replace(tzinfo=None)
    return now.replace(microsecond=now.microsecond // 1000 * 1000)


# TIMESTAMP(3) on PostgreSQL, as Prisma creates it; a plain DATETIME elsewhere (the SQLite tests).
Timestamp = DateTime().with_variant(TIMESTAMP(precision=3), "postgresql")


class Task(Base):
    __tablename__ = "Task"

    id: Mapped[str] = mapped_column(Text, primary_key=True, default=lambda: str(uuid.uuid4()))
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    assignee: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[Priority] = mapped_column(
        Enum(Priority, name="Priority", values_callable=_values),
        nullable=False,
        default=Priority.MEDIUM,
    )
    due_date: Mapped[str] = mapped_column("dueDate", Text, nullable=False, default="")
    progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[Status] = mapped_column(
        Enum(Status, name="Status", values_callable=_values),
        nullable=False,
        default=Status.TODO,
    )
    created_at: Mapped[datetime] = mapped_column(
        "createdAt", Timestamp, nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt", Timestamp, nullable=False, default=utc_now, onupdate=utc_now
    )
