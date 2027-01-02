"""Test setup.

Tests run on an in-memory SQLite database by default, so they need nothing
installed. Set TEST_DATABASE_URL to a throwaway PostgreSQL database to run
the same tests on PostgreSQL. Its tables are dropped after the run.

`client` is signed in as a fresh user; `anon` sends no token, and
`sign_up` makes more users for the tests that check one user can't reach
another's tasks.
"""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("JWT_SECRET", "test-secret-that-is-at-least-32-characters-long")

from app.config import to_sqlalchemy_url  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture(scope="session")
def engine():
    url = os.environ.get("TEST_DATABASE_URL")
    if url:
        engine = create_engine(to_sqlalchemy_url(url))
    else:
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def app(engine):
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override_get_db():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app = create_app()
    app.dependency_overrides[get_db] = override_get_db
    yield app

    # Each test starts with an empty table.
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())


@pytest.fixture
def anon(app):
    """A client that sends no login token."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def sign_up(anon):
    """Registers a user and returns the headers that sign requests in as them."""

    def _sign_up(email="sara@example.com", name="Sara Haddad", password="correct horse"):
        response = anon.post(
            "/api/auth/register", json={"name": name, "email": email, "password": password}
        )
        assert response.status_code == 201, response.text
        return {"Authorization": f"Bearer {response.json()['data']['token']}"}

    return _sign_up


@pytest.fixture
def client(app, sign_up):
    """A client signed in as a new user."""
    with TestClient(app, headers=sign_up()) as test_client:
        yield test_client


@pytest.fixture
def make_task(client):
    def _make(**fields):
        body = {"title": "Write the API docs", "assignee": "Omar Khalil", **fields}
        response = client.post("/api/tasks", json=body)
        assert response.status_code == 201, response.text
        return response.json()["data"]

    return _make
