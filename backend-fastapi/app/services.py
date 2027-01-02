"""Database work. The routers stay thin; every query is here.

Every task query is scoped to one user: a task that belongs to someone else is
reported as "Task not found", the same as one that doesn't exist, so ids of
other people's tasks can't be probed.
"""

import uuid
from datetime import date, timedelta

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.errors import ApiError
from app.models import Priority, Status, Task, User, utc_now
from app.schemas import LoginIn, RegisterIn, TaskCreate, TaskUpdate
from app.security import hash_password, verify_password

# ---------------------------------------------------------------- accounts


def register(db: Session, data: RegisterIn) -> User:
    if db.scalar(select(User.id).where(User.email == data.email)) is not None:
        raise ApiError(409, "An account with this email already exists")
    user = User(name=data.name, email=data.email, password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:  # Two sign-ups with the same email at once.
        db.rollback()
        raise ApiError(409, "An account with this email already exists") from exc
    return user


def authenticate(db: Session, data: LoginIn) -> User:
    user = db.scalar(select(User).where(User.email == data.email))
    # verify_password runs even for an unknown email, so both take the same time.
    if not verify_password(data.password, user.password_hash if user else ""):
        raise ApiError(401, "Incorrect email or password")
    return user


def delete_expired_demos(db: Session) -> int:
    """Deletes demo accounts older than DEMO_HOURS, with their tasks."""
    cutoff = utc_now() - timedelta(hours=get_settings().demo_hours)
    expired = select(User.id).where(User.is_demo.is_(True), User.created_at < cutoff)
    # Tasks first: SQLite (the tests) doesn't enforce ON DELETE CASCADE by default.
    db.execute(delete(Task).where(Task.user_id.in_(expired)))
    result = db.execute(delete(User).where(User.id.in_(expired)))
    return result.rowcount or 0


def _demo_tasks(today: date) -> list[dict]:
    def due(days: int) -> str:
        return (today + timedelta(days=days)).isoformat()

    return [
        {
            "title": "Prepare the sprint demo",
            "description": "Slides and a short walkthrough of the board.",
            "assignee": "Sara Haddad",
            "priority": Priority.HIGH,
            "due_date": due(-2),
            "status": Status.DONE,
            "progress": 100,
        },
        {
            "title": "Filter tasks by assignee",
            "description": "Dropdown with every person who has a task.",
            "assignee": "Lina Nasser",
            "priority": Priority.MEDIUM,
            "due_date": due(4),
            "status": Status.IN_PROGRESS,
            "progress": 35,
        },
        {
            "title": "Add dark mode",
            "description": "Follow the system theme, with a toggle in the sidebar.",
            "assignee": "Yousef Amin",
            "priority": Priority.MEDIUM,
            "due_date": due(-4),
            "status": Status.DONE,
            "progress": 100,
        },
        {
            "title": "Write the API docs",
            "description": "Endpoints, request bodies and error responses.",
            "assignee": "Omar Khalil",
            "priority": Priority.LOW,
            "due_date": due(10),
            "status": Status.TODO,
            "progress": 10,
        },
        {
            "title": "Fix date picker on Safari",
            "description": "The due date input shows an empty value after editing.",
            "assignee": "Lina Nasser",
            "priority": Priority.HIGH,
            "due_date": due(1),
            "status": Status.TODO,
            "progress": 15,
        },
        {
            "title": "Set up CI for the API",
            "description": "Run lint and tests on every pull request.",
            "assignee": "Omar Khalil",
            "priority": Priority.MEDIUM,
            "due_date": due(7),
            "status": Status.TODO,
            "progress": 0,
        },
        {
            "title": "Write the onboarding checklist",
            "description": "First-week steps for new teammates.",
            "assignee": "Sara Haddad",
            "priority": Priority.LOW,
            "due_date": due(3),
            "status": Status.IN_PROGRESS,
            "progress": 60,
        },
    ]


def create_demo_user(db: Session) -> User:
    """A fresh demo account with sample tasks, so no visitor sees another's changes."""
    delete_expired_demos(db)
    user = User(
        name="Demo User",
        email=f"demo-{uuid.uuid4().hex[:12]}@demo.invalid",
        password_hash="",
        is_demo=True,
    )
    db.add(user)
    db.flush()
    created = utc_now()
    # Spaced a second apart so "newest first" keeps the list order.
    for offset, fields in enumerate(_demo_tasks(date.today())):
        stamp = created - timedelta(seconds=offset)
        db.add(Task(user_id=user.id, created_at=stamp, updated_at=stamp, **fields))
    db.commit()
    return user


# ------------------------------------------------------------------- tasks


def list_tasks(
    db: Session, user: User, priority: Priority | None = None, assignee: str | None = None
) -> list[Task]:
    query = select(Task).where(Task.user_id == user.id).order_by(Task.created_at.desc())
    if priority is not None:
        query = query.where(Task.priority == priority)
    if assignee is not None:
        query = query.where(Task.assignee == assignee)
    return list(db.scalars(query))


def list_assignees(db: Session, user: User) -> list[str]:
    query = select(Task.assignee).where(Task.user_id == user.id).distinct().order_by(Task.assignee)
    return list(db.scalars(query))


def get_task(db: Session, user: User, task_id: str) -> Task:
    task = db.scalar(select(Task).where(Task.id == task_id, Task.user_id == user.id))
    if task is None:
        raise ApiError(404, "Task not found")
    return task


def create_task(db: Session, user: User, data: TaskCreate) -> Task:
    task = Task(user_id=user.id, **data.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, user: User, task_id: str, data: TaskUpdate) -> Task:
    task = get_task(db, user, task_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    # Set it here so even an empty update counts, as with Prisma's @updatedAt.
    task.updated_at = utc_now()
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, user: User, task_id: str) -> None:
    task = get_task(db, user, task_id)
    db.delete(task)
    db.commit()
