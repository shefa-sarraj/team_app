"""Test setup.

Tests run on an in-memory SQLite database by default, so they need nothing
installed. Set TEST_DATABASE_URL to a throwaway PostgreSQL database to run
the same tests on PostgreSQL. Its tables are dropped after the run.
"""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ.setdefault("DATABASE_URL", "sqlite://")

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
def client(engine):
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override_get_db():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app = create_app()
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client

    # Each test starts with an empty table.
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())


@pytest.fixture
def make_task(client):
    def _make(**fields):
        body = {"title": "Write the API docs", "assignee": "Omar Khalil", **fields}
        response = client.post("/api/tasks", json=body)
        assert response.status_code == 201, response.text
        return response.json()["data"]

    return _make
