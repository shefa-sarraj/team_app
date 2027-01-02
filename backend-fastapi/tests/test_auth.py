"""Accounts, login tokens, and keeping each user's tasks to themselves."""

from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import services
from app.config import get_settings
from app.errors import ApiError
from app.models import Task, User, utc_now
from app.ratelimit import RateLimiter
from app.schemas import LoginIn
from app.security import ALGORITHM


def assert_failure(response, status, message):
    assert response.status_code == status, response.text
    assert response.json() == {"success": False, "data": None, "message": message}


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


REGISTER = {"name": "Sara Haddad", "email": "Sara@Example.com", "password": "correct horse"}

# ----------------------------------------------------------------- register


def test_register_returns_a_token_and_the_user(anon):
    response = anon.post("/api/auth/register", json=REGISTER)

    assert response.status_code == 201
    data = response.json()["data"]
    assert data["user"] == {
        "id": data["user"]["id"],
        "name": "Sara Haddad",
        "email": "sara@example.com",  # lowercased
        "isDemo": False,
    }
    me = anon.get("/api/auth/me", headers=bearer(data["token"]))
    assert me.json()["data"]["email"] == "sara@example.com"


def test_register_never_returns_or_stores_the_password(anon, engine):
    response = anon.post("/api/auth/register", json=REGISTER)

    assert "correct horse" not in response.text
    assert "passwordHash" not in response.text
    with Session(engine) as db:
        stored = db.scalar(select(User.password_hash))
    assert stored.startswith("$argon2")
    assert "correct horse" not in stored


def test_register_rejects_a_taken_email_in_any_case(anon):
    anon.post("/api/auth/register", json=REGISTER)
    again = {**REGISTER, "email": "SARA@example.COM"}
    assert_failure(
        anon.post("/api/auth/register", json=again),
        409,
        "An account with this email already exists",
    )


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"password": "short"}, "password must be at least 8 characters"),
        ({"password": "x" * 129}, "password must be at most 128 characters"),
        ({"email": "not-an-email"}, "email must be a valid email address"),
        ({"name": "   "}, "name is required"),
        ({"name": "x" * 61}, "name must be at most 60 characters"),
    ],
)
def test_register_rejects_invalid_input(anon, change, message):
    assert_failure(anon.post("/api/auth/register", json={**REGISTER, **change}), 400, message)


# -------------------------------------------------------------------- login


def test_login_with_the_right_password(anon, sign_up):
    sign_up(email="sara@example.com", password="correct horse")

    response = anon.post(
        "/api/auth/login", json={"email": " SARA@example.com", "password": "correct horse"}
    )

    assert response.status_code == 200
    token = response.json()["data"]["token"]
    assert anon.get("/api/auth/me", headers=bearer(token)).status_code == 200


@pytest.mark.parametrize(
    "body",
    [
        {"email": "sara@example.com", "password": "wrong horse"},
        {"email": "nobody@example.com", "password": "correct horse"},
    ],
)
def test_login_gives_one_message_for_a_wrong_email_or_password(anon, sign_up, body):
    sign_up(email="sara@example.com", password="correct horse")
    assert_failure(anon.post("/api/auth/login", json=body), 401, "Incorrect email or password")


# ------------------------------------------------------------------- tokens


def test_task_routes_need_a_token(anon):
    for method, path in [
        ("GET", "/api/tasks"),
        ("POST", "/api/tasks"),
        ("GET", "/api/tasks/assignees"),
        ("GET", "/api/tasks/some-id"),
        ("PUT", "/api/tasks/some-id"),
        ("DELETE", "/api/tasks/some-id"),
        ("GET", "/api/auth/me"),
    ]:
        assert_failure(anon.request(method, path), 401, "Sign in to continue")


def test_health_and_docs_need_no_token(anon):
    assert anon.get("/api/health").status_code == 200
    assert anon.get("/docs").status_code == 200


@pytest.mark.parametrize(
    "header",
    [
        "Bearer not-a-jwt",
        "Bearer " + jwt.encode({"sub": "x", "exp": 9999999999}, "another-secret-" * 3, ALGORITHM),
    ],
)
def test_a_forged_token_is_rejected(anon, header):
    assert_failure(
        anon.get("/api/tasks", headers={"Authorization": header}), 401, "Invalid login token"
    )


def test_an_expired_token_is_rejected(anon, sign_up):
    user_id = anon.get("/api/auth/me", headers=sign_up()).json()["data"]["id"]
    past = datetime.now(UTC) - timedelta(days=1)
    token = jwt.encode(
        {"sub": user_id, "iat": past - timedelta(days=7), "exp": past},
        get_settings().jwt_secret,
        ALGORITHM,
    )
    assert_failure(
        anon.get("/api/tasks", headers=bearer(token)),
        401,
        "Your session has expired, please sign in again",
    )


def test_a_token_for_a_deleted_user_is_rejected(anon, sign_up, engine):
    headers = sign_up()
    with Session(engine) as db:
        db.query(User).delete()
        db.commit()
    assert_failure(
        anon.get("/api/tasks", headers=headers),
        401,
        "Your session has expired, please sign in again",
    )


# ---------------------------------------------------------------- isolation


def test_users_only_see_and_change_their_own_tasks(anon, sign_up):
    sara = sign_up(email="sara@example.com")
    omar = sign_up(email="omar@example.com", name="Omar Khalil")
    task = anon.post(
        "/api/tasks", json={"title": "Sara's task", "assignee": "Lina Nasser"}, headers=sara
    ).json()["data"]
    path = f"/api/tasks/{task['id']}"

    # Omar sees nothing of Sara's, and her task looks missing to him.
    assert anon.get("/api/tasks", headers=omar).json()["data"] == []
    assert anon.get("/api/tasks/assignees", headers=omar).json()["data"] == []
    assert_failure(anon.get(path, headers=omar), 404, "Task not found")
    assert_failure(anon.put(path, json={"title": "Mine"}, headers=omar), 404, "Task not found")
    assert_failure(anon.delete(path, headers=omar), 404, "Task not found")

    # And Sara's task is untouched.
    mine = anon.get(path, headers=sara).json()["data"]
    assert mine["title"] == "Sara's task"
    assert [t["id"] for t in anon.get("/api/tasks", headers=sara).json()["data"]] == [task["id"]]


def test_the_owner_is_not_part_of_the_task_body(client):
    body = {"title": "Set up CI", "assignee": "Omar Khalil", "userId": "someone-else"}
    task = client.post("/api/tasks", json=body).json()["data"]
    assert "userId" not in task
    assert client.get(f"/api/tasks/{task['id']}").status_code == 200


# --------------------------------------------------------------------- demo


def test_demo_gives_a_new_account_with_sample_tasks(anon):
    response = anon.post("/api/auth/demo")

    assert response.status_code == 201
    data = response.json()["data"]
    assert data["user"]["isDemo"] is True
    assert data["user"]["name"] == "Demo User"
    tasks = anon.get("/api/tasks", headers=bearer(data["token"])).json()["data"]
    assert len(tasks) == 7
    assert {task["status"] for task in tasks} == {"todo", "in-progress", "done"}
    assert tasks[0]["title"] == "Prepare the sprint demo"  # newest first


def test_each_demo_visitor_gets_their_own_board(anon):
    first = bearer(anon.post("/api/auth/demo").json()["data"]["token"])
    second = bearer(anon.post("/api/auth/demo").json()["data"]["token"])
    task_id = anon.get("/api/tasks", headers=first).json()["data"][0]["id"]

    anon.delete(f"/api/tasks/{task_id}", headers=first)

    assert len(anon.get("/api/tasks", headers=first).json()["data"]) == 6
    assert len(anon.get("/api/tasks", headers=second).json()["data"]) == 7


def test_old_demo_accounts_are_deleted_with_their_tasks(anon, sign_up, engine):
    sign_up()  # a real account, which must survive
    anon.post("/api/auth/demo")
    with Session(engine) as db:
        db.query(User).filter(User.is_demo.is_(True)).update(
            {User.created_at: utc_now() - timedelta(hours=25)}
        )
        db.commit()

    anon.post("/api/auth/demo")  # cleans up on the way in

    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(User)) == 2
        assert db.scalar(select(func.count()).select_from(Task)) == 7


def test_demo_accounts_cannot_log_in_with_a_password(anon, engine):
    anon.post("/api/auth/demo")
    with Session(engine) as db:
        demo = db.scalar(select(User).where(User.is_demo.is_(True)))
        assert demo.password_hash == ""
        # Its address is on the reserved .invalid domain, so it can't even be typed in...
        assert demo.email.endswith("@demo.invalid")
        assert (
            anon.post("/api/auth/login", json={"email": demo.email, "password": "x"}).status_code
            == 400
        )
        # ...and with no password hash, no password matches it.
        login = LoginIn.model_construct(email=demo.email, password="")
        with pytest.raises(ApiError) as error:
            services.authenticate(db, login)
    assert error.value.status_code == 401


# --------------------------------------------------------------- rate limit


def test_login_is_rate_limited(anon):
    body = {"email": "sara@example.com", "password": "wrong horse"}
    for _ in range(10):
        assert anon.post("/api/auth/login", json=body).status_code == 401
    assert_failure(
        anon.post("/api/auth/login", json=body),
        429,
        "Too many attempts, please wait a minute and try again",
    )


def test_rate_limit_is_per_client_ip(anon):
    body = {"email": "sara@example.com", "password": "wrong horse"}
    for _ in range(10):
        anon.post("/api/auth/login", json=body, headers={"X-Forwarded-For": "1.1.1.1"})
    blocked = anon.post("/api/auth/login", json=body, headers={"X-Forwarded-For": "1.1.1.1"})
    other = anon.post("/api/auth/login", json=body, headers={"X-Forwarded-For": "2.2.2.2"})
    assert blocked.status_code == 429
    assert other.status_code == 401


def test_rate_limit_window_slides():
    now = [0.0]
    limiter = RateLimiter(clock=lambda: now[0])
    assert all(limiter.hit("k", limit=2, window=60) for _ in range(2))
    assert not limiter.hit("k", limit=2, window=60)
    now[0] = 61
    assert limiter.hit("k", limit=2, window=60)
