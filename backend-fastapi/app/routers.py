"""HTTP routes.

The task routes keep the paths, methods and status codes of backend/src/routes,
and now need a login token: each user sees and changes only their own tasks.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import services
from app.db import get_db
from app.errors import ApiError
from app.models import Priority, User
from app.ratelimit import rate_limit
from app.schemas import (
    AuthOut,
    DeletedTask,
    Envelope,
    HealthStatus,
    LoginIn,
    RegisterIn,
    TaskCreate,
    TaskOut,
    TaskUpdate,
    UserOut,
    success,
)
from app.security import CurrentUser, create_token

DB = Annotated[Session, Depends(get_db)]

health_router = APIRouter(prefix="/api", tags=["health"])
auth_router = APIRouter(prefix="/api/auth", tags=["auth"])
tasks_router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _task(task) -> dict:
    return TaskOut.model_validate(task).model_dump(mode="json", by_alias=True)


def _auth(user: User) -> dict:
    body = AuthOut(token=create_token(user), user=UserOut.model_validate(user))
    return body.model_dump(mode="json", by_alias=True)


@health_router.get("/health", response_model=Envelope[HealthStatus])
def get_health(db: DB):
    """Checks that the database answers."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise ApiError(503, "Database connection unavailable") from exc
    return success({"status": "ok"})


# ------------------------------------------------------------------- auth


@auth_router.post(
    "/register",
    status_code=201,
    response_model=Envelope[AuthOut],
    dependencies=[Depends(rate_limit("register", limit=5))],
)
def register(data: RegisterIn, db: DB):
    """Creates an account and signs it in. Passwords need at least 8 characters."""
    return success(_auth(services.register(db, data)))


@auth_router.post(
    "/login",
    response_model=Envelope[AuthOut],
    dependencies=[Depends(rate_limit("login", limit=10))],
)
def login(data: LoginIn, db: DB):
    """Returns a token to send as `Authorization: Bearer <token>`."""
    return success(_auth(services.authenticate(db, data)))


@auth_router.post(
    "/demo",
    status_code=201,
    response_model=Envelope[AuthOut],
    dependencies=[Depends(rate_limit("demo", limit=5))],
)
def demo(db: DB):
    """A new demo account with sample tasks. It is deleted after 24 hours."""
    return success(_auth(services.create_demo_user(db)))


@auth_router.get("/me", response_model=Envelope[UserOut])
def me(user: CurrentUser):
    """The signed-in user."""
    return success(UserOut.model_validate(user).model_dump(mode="json", by_alias=True))


# ------------------------------------------------------------------ tasks


@tasks_router.get("", response_model=Envelope[list[TaskOut]])
def list_tasks(
    db: DB,
    user: CurrentUser,
    priority: Priority | None = None,
    assignee: Annotated[str | None, Query(min_length=1)] = None,
):
    """Lists your tasks, newest first, optionally filtered by priority and assignee."""
    return success([_task(task) for task in services.list_tasks(db, user, priority, assignee)])


@tasks_router.get("/assignees", response_model=Envelope[list[str]])
def list_assignees(db: DB, user: CurrentUser):
    """Everyone who has at least one of your tasks, sorted by name."""
    return success(services.list_assignees(db, user))


@tasks_router.get("/{task_id}", response_model=Envelope[TaskOut])
def get_task(task_id: str, db: DB, user: CurrentUser):
    return success(_task(services.get_task(db, user, task_id)))


@tasks_router.post("", status_code=201, response_model=Envelope[TaskOut])
def create_task(data: TaskCreate, db: DB, user: CurrentUser):
    return success(_task(services.create_task(db, user, data)))


@tasks_router.put("/{task_id}", response_model=Envelope[TaskOut])
def update_task(task_id: str, data: TaskUpdate, db: DB, user: CurrentUser):
    """Changes only the fields that are sent."""
    return success(_task(services.update_task(db, user, task_id, data)))


@tasks_router.delete("/{task_id}", response_model=Envelope[DeletedTask])
def delete_task(task_id: str, db: DB, user: CurrentUser):
    services.delete_task(db, user, task_id)
    return success({"id": task_id})
