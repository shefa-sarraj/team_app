"""HTTP routes. Same paths, methods and status codes as backend/src/routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import services
from app.db import get_db
from app.errors import ApiError
from app.models import Priority
from app.schemas import (
    DeletedTask,
    Envelope,
    HealthStatus,
    TaskCreate,
    TaskOut,
    TaskUpdate,
    success,
)

DB = Annotated[Session, Depends(get_db)]

health_router = APIRouter(prefix="/api", tags=["health"])
tasks_router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _task(task) -> dict:
    return TaskOut.model_validate(task).model_dump(mode="json", by_alias=True)


@health_router.get("/health", response_model=Envelope[HealthStatus])
def get_health(db: DB):
    """Checks that the database answers."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise ApiError(503, "Database connection unavailable") from exc
    return success({"status": "ok"})


@tasks_router.get("", response_model=Envelope[list[TaskOut]])
def list_tasks(
    db: DB,
    priority: Priority | None = None,
    assignee: Annotated[str | None, Query(min_length=1)] = None,
):
    """Lists tasks, newest first, optionally filtered by priority and assignee."""
    return success([_task(task) for task in services.list_tasks(db, priority, assignee)])


@tasks_router.get("/assignees", response_model=Envelope[list[str]])
def list_assignees(db: DB):
    """Everyone who has at least one task, sorted by name."""
    return success(services.list_assignees(db))


@tasks_router.get("/{task_id}", response_model=Envelope[TaskOut])
def get_task(task_id: str, db: DB):
    return success(_task(services.get_task(db, task_id)))


@tasks_router.post("", status_code=201, response_model=Envelope[TaskOut])
def create_task(data: TaskCreate, db: DB):
    return success(_task(services.create_task(db, data)))


@tasks_router.put("/{task_id}", response_model=Envelope[TaskOut])
def update_task(task_id: str, data: TaskUpdate, db: DB):
    """Changes only the fields that are sent."""
    return success(_task(services.update_task(db, task_id, data)))


@tasks_router.delete("/{task_id}", response_model=Envelope[DeletedTask])
def delete_task(task_id: str, db: DB):
    services.delete_task(db, task_id)
    return success({"id": task_id})
