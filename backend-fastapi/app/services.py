"""Task queries. The routers stay thin; everything that touches the database is here."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ApiError
from app.models import Priority, Task, utc_now
from app.schemas import TaskCreate, TaskUpdate


def list_tasks(
    db: Session, priority: Priority | None = None, assignee: str | None = None
) -> list[Task]:
    query = select(Task).order_by(Task.created_at.desc())
    if priority is not None:
        query = query.where(Task.priority == priority)
    if assignee is not None:
        query = query.where(Task.assignee == assignee)
    return list(db.scalars(query))


def list_assignees(db: Session) -> list[str]:
    query = select(Task.assignee).distinct().order_by(Task.assignee)
    return list(db.scalars(query))


def get_task(db: Session, task_id: str) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise ApiError(404, "Task not found")
    return task


def create_task(db: Session, data: TaskCreate) -> Task:
    task = Task(**data.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, task_id: str, data: TaskUpdate) -> Task:
    task = get_task(db, task_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    # Set it here so even an empty update counts, as with Prisma's @updatedAt.
    task.updated_at = utc_now()
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task_id: str) -> None:
    task = get_task(db, task_id)
    db.delete(task)
    db.commit()
