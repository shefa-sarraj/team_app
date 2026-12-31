# Team Task Board API (FastAPI)

A Python version of the Team Task Board REST API, built with **FastAPI**, **SQLAlchemy 2**, **Pydantic v2** and **Alembic**.

**Live:** [team-app-api.vercel.app/docs](https://team-app-api.vercel.app/docs), deployed on Vercel with a Neon PostgreSQL database.

It is a drop-in replacement for the Express backend in [`../backend`](../backend): same routes, same `{ success, data, message }` responses, same validation messages, and the same PostgreSQL tables. The React frontend works with either one without changes, and both can run on the same database.

## Stack

| Concern | Express backend | This backend |
|---|---|---|
| Framework | Express 5 | FastAPI |
| Database access | Prisma | SQLAlchemy 2 (typed `Mapped` models) |
| Validation | Zod | Pydantic v2 |
| Migrations | Prisma Migrate | Alembic |
| API docs | (none) | OpenAPI, Swagger UI at `/docs` |
| Tests | (none) | pytest, 33 tests, on SQLite or PostgreSQL |

## Run it

Needs Python 3.11+ and [uv](https://docs.astral.sh/uv/).

```bash
cd backend-fastapi
cp .env.example .env          # then set DATABASE_URL
uv sync
uv run alembic upgrade head   # creates the Task table
uv run uvicorn app.main:app --reload --port 4000
```

Then open http://localhost:4000/docs, or point the frontend at it with `VITE_API_BASE_URL=http://localhost:4000`.

**Deploying on Vercel:** import the repository with `backend-fastapi` as the Root Directory (Vercel detects FastAPI), and connect a Neon database from the project's Storage tab, which sets `DATABASE_URL`. Create the tables once with `alembic upgrade head`, or run the SQL from `alembic upgrade head --sql` in the database's SQL editor, then redeploy so the new variables apply.

**Already ran the Express backend's Prisma migrations on this database?** The table is already there, so mark it as migrated instead:

```bash
uv run alembic stamp head
```

## Endpoints

| Method | Path | Does |
|---|---|---|
| GET | `/api/health` | Checks the database answers (503 if not) |
| GET | `/api/tasks?priority=&assignee=` | Lists tasks, newest first |
| GET | `/api/tasks/assignees` | Everyone with a task, sorted |
| GET | `/api/tasks/{id}` | One task |
| POST | `/api/tasks` | Creates a task (201) |
| PUT | `/api/tasks/{id}` | Changes only the fields sent |
| DELETE | `/api/tasks/{id}` | Deletes a task |

Every response has the same shape:

```json
{ "success": true, "data": { "id": "…", "title": "Set up CI", "progress": 40, "status": "todo" }, "message": null }
{ "success": false, "data": null, "message": "progress must be between 0 and 100" }
```

Validation errors are `400` with one readable message (FastAPI's default is `422` with a list), unknown tasks are `404 Task not found`, and unknown routes are `404 Route not found`, as in the Express API.

## Tests

```bash
uv run pytest                # in-memory SQLite, nothing to install
TEST_DATABASE_URL="postgresql://postgres@localhost:5432/teamapp_test" uv run pytest   # same tests on PostgreSQL
uv run ruff check . && uv run ruff format --check .
```

The tests cover the contract the frontend relies on: defaults, trimming, every validation rule, filters and ordering, partial updates, `null` handling, 404s, unknown routes and CORS.

## Layout

```
app/
  main.py      app factory, CORS, routers
  config.py    settings from the environment; accepts Prisma-style DATABASE_URLs
  db.py        engine and the per-request session
  models.py    the Task table (mapped to Prisma's camelCase columns and enum types)
  schemas.py   request and response models
  services.py  database queries
  routers.py   HTTP routes
  errors.py    keeps every error in the { success, data, message } shape
migrations/    Alembic (one revision, matching both Prisma migrations)
tests/
```
