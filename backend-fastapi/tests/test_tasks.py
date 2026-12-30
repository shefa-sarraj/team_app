"""The API contract the frontend relies on (src/services/taskService.js)."""

import re

import pytest

ISO_UTC = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$")


def assert_failure(response, status_code, message):
    assert response.status_code == status_code
    assert response.json() == {"success": False, "data": None, "message": message}


# Health


def test_health_reports_ok(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"success": True, "data": {"status": "ok"}, "message": None}


# Create


def test_create_returns_the_task_with_defaults(client):
    response = client.post("/api/tasks", json={"title": "  Set up CI  ", "assignee": "Omar Khalil"})

    assert response.status_code == 201
    body = response.json()
    assert body["success"] is True
    assert body["message"] is None
    task = body["data"]
    assert task["title"] == "Set up CI"  # trimmed
    assert task["description"] == ""
    assert task["dueDate"] == ""
    assert task["priority"] == "medium"
    assert task["status"] == "todo"
    assert task["progress"] == 0
    assert ISO_UTC.match(task["createdAt"])
    assert ISO_UTC.match(task["updatedAt"])
    assert set(task) == {
        "id",
        "title",
        "description",
        "assignee",
        "priority",
        "dueDate",
        "progress",
        "status",
        "createdAt",
        "updatedAt",
    }


def test_create_keeps_every_field(make_task):
    task = make_task(
        description="Endpoints and errors",
        dueDate="2027-01-09",
        priority="high",
        status="in-progress",
        progress=40,
    )
    assert task["description"] == "Endpoints and errors"
    assert task["dueDate"] == "2027-01-09"
    assert task["priority"] == "high"
    assert task["status"] == "in-progress"
    assert task["progress"] == 40


def test_create_ignores_unknown_fields(make_task):
    task = make_task(owner="someone", id="chosen-by-client")
    assert "owner" not in task
    assert task["id"] != "chosen-by-client"


@pytest.mark.parametrize(
    ("body", "message"),
    [
        ({"assignee": "Omar"}, "title is required"),
        ({"title": "   ", "assignee": "Omar"}, "title is required"),
        ({"title": "Docs"}, "assignee is required"),
        (
            {"title": "Docs", "assignee": "Omar", "progress": 140},
            "progress must be between 0 and 100",
        ),
        (
            {"title": "Docs", "assignee": "Omar", "progress": -1},
            "progress must be between 0 and 100",
        ),
        (
            {"title": "Docs", "assignee": "Omar", "progress": 12.5},
            "progress must be a whole number",
        ),
        (
            {"title": "Docs", "assignee": "Omar", "progress": "40"},
            "progress must be a whole number",
        ),
        (
            {"title": "Docs", "assignee": "Omar", "priority": "urgent"},
            "priority must be one of: low, medium or high",
        ),
        (
            {"title": "Docs", "assignee": "Omar", "status": "doing"},
            "status must be one of: todo, in-progress or done",
        ),
        ({"title": 42, "assignee": "Omar"}, "title must be text"),
    ],
)
def test_create_rejects_invalid_input(client, body, message):
    assert_failure(client.post("/api/tasks", json=body), 400, message)


def test_create_rejects_a_body_that_is_not_json(client):
    response = client.post(
        "/api/tasks", content="{not json", headers={"Content-Type": "application/json"}
    )
    assert_failure(response, 400, "Request body is not valid JSON")


# Read


def test_list_is_newest_first(client, make_task):
    first = make_task(title="First")
    second = make_task(title="Second")

    response = client.get("/api/tasks")

    assert response.status_code == 200
    ids = [task["id"] for task in response.json()["data"]]
    assert ids == [second["id"], first["id"]]


def test_list_filters_by_priority_and_assignee(client, make_task):
    make_task(title="A", assignee="Lina Nasser", priority="high")
    make_task(title="B", assignee="Lina Nasser", priority="low")
    make_task(title="C", assignee="Sara Haddad", priority="high")

    by_person = client.get("/api/tasks", params={"assignee": "Lina Nasser"}).json()["data"]
    assert sorted(task["title"] for task in by_person) == ["A", "B"]

    both = client.get("/api/tasks", params={"assignee": "Lina Nasser", "priority": "high"})
    assert [task["title"] for task in both.json()["data"]] == ["A"]


def test_list_rejects_an_unknown_priority(client):
    assert_failure(
        client.get("/api/tasks", params={"priority": "all"}),
        400,
        "priority must be one of: low, medium or high",
    )


def test_assignees_are_unique_and_sorted(client, make_task):
    make_task(assignee="Sara Haddad")
    make_task(assignee="Lina Nasser")
    make_task(assignee="Sara Haddad")

    response = client.get("/api/tasks/assignees")
    assert response.json()["data"] == ["Lina Nasser", "Sara Haddad"]


def test_get_one_task(client, make_task):
    task = make_task()
    response = client.get(f"/api/tasks/{task['id']}")
    assert response.status_code == 200
    assert response.json()["data"] == task


def test_get_a_missing_task(client):
    assert_failure(client.get("/api/tasks/does-not-exist"), 404, "Task not found")


# Update


def test_update_changes_only_the_fields_sent(client, make_task):
    task = make_task(description="Keep me", progress=10)

    response = client.put(f"/api/tasks/{task['id']}", json={"status": "done", "progress": 100})

    assert response.status_code == 200
    updated = response.json()["data"]
    assert updated["status"] == "done"
    assert updated["progress"] == 100
    assert updated["description"] == "Keep me"
    assert updated["title"] == task["title"]
    assert updated["createdAt"] == task["createdAt"]
    assert updated["updatedAt"] >= task["updatedAt"]


def test_update_rejects_null(client, make_task):
    task = make_task()
    assert_failure(
        client.put(f"/api/tasks/{task['id']}", json={"title": None}), 400, "title can't be null"
    )


def test_update_rejects_a_blank_title(client, make_task):
    task = make_task()
    assert_failure(
        client.put(f"/api/tasks/{task['id']}", json={"title": " "}), 400, "title is required"
    )


def test_update_a_missing_task(client):
    assert_failure(client.put("/api/tasks/nope", json={"progress": 5}), 404, "Task not found")


# Delete


def test_delete_removes_the_task(client, make_task):
    task = make_task()

    response = client.delete(f"/api/tasks/{task['id']}")

    assert response.status_code == 200
    assert response.json() == {"success": True, "data": {"id": task["id"]}, "message": None}
    assert client.get(f"/api/tasks/{task['id']}").status_code == 404


def test_delete_a_missing_task(client):
    assert_failure(client.delete("/api/tasks/nope"), 404, "Task not found")


# Unknown routes and CORS


def test_unknown_route(client):
    assert_failure(client.get("/api/nothing-here"), 404, "Route not found")


def test_unsupported_method(client):
    assert_failure(client.patch("/api/tasks/some-id", json={}), 404, "Route not found")


def test_cors_allows_the_local_frontend(client):
    response = client.options(
        "/api/tasks",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "PUT"},
    )
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_root_opens_the_docs(client):
    response = client.get("/", follow_redirects=False)
    assert response.status_code == 307
    assert response.headers["location"] == "/docs"
