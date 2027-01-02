# Team Task Board API (FastAPI)

A Python version of the Team Task Board REST API, built with **FastAPI**, **SQLAlchemy 2**, **Pydantic v2** and **Alembic**.

**Live:** [team-app-api.vercel.app/docs](https://team-app-api.vercel.app/docs), deployed on Vercel with a Neon PostgreSQL database.

It started as a copy of the Express backend in [`../backend`](../backend), with the same routes, the same `{ success, data, message }` responses and validation messages, and the same Task table. Version 3 adds **accounts**: sign-up and sign-in with hashed passwords, JWT sessions, demo accounts, and tasks that belong to one user each. The Express backend stays the v1 API without accounts.

## Accounts

- **Passwords** are hashed with Argon2 ([pwdlib](https://github.com/frankie567/pwdlib)); only the hash is stored. Emails are stored lowercase, so sign-in isn't case sensitive.
- **Sessions** are JWTs (HS256) signed with `JWT_SECRET`, valid for 7 days. Send them as `Authorization: Bearer <token>`.
- **Each user only reaches their own tasks.** Every query filters on the owner, and someone else's task answers `404 Task not found`, exactly like a missing one, so task ids can't be probed.
- **Sign-in errors** don't reveal which emails have accounts: a wrong email and a wrong password get the same message, and take the same time.
- **Demo accounts** (`POST /api/auth/demo`) come with 7 sample tasks. Each call makes a new one, so visitors never see each other's changes, and accounts older than 24 hours are deleted with their tasks.
- **Rate limits** on register, login and demo slow down password guessing (in memory per instance, see `app/ratelimit.py`).

## Stack

| Concern | Express backend | This backend |
|---|---|---|
| Framework | Express 5 | FastAPI |
| Database access | Prisma | SQLAlchemy 2 (typed `Mapped` models) |
| Validation | Zod | Pydantic v2 |
| Migrations | Prisma Migrate | Alembic |
| Accounts | (none) | Argon2 passwords, JWT, per-user tasks, demo accounts |
| API docs | (none) | OpenAPI, Swagger UI at `/docs` |
| Tests | (none) | pytest, 60 tests, on SQLite or PostgreSQL |

## Run it

Needs Python 3.11+ and [uv](https://docs.astral.sh/uv/).

```bash
cd backend-fastapi
cp .env.example .env          # then set DATABASE_URL and JWT_SECRET
uv sync
uv run alembic upgrade head   # creates the User and Task tables
uv run uvicorn app.main:app --reload --port 4000
```

Then open http://localhost:4000/docs (run `POST /api/auth/demo`, press **Authorize**, paste the token), or point the frontend at it with `VITE_API_BASE_URL=http://localhost:4000`.

**Deploying on Vercel:** import the repository with `backend-fastapi` as the Root Directory (Vercel detects FastAPI), and connect a Neon database from the project's Storage tab, which sets `DATABASE_URL`, and add a `JWT_SECRET` environment variable. Create the tables once with `alembic upgrade head`, or run the SQL from `alembic upgrade head --sql` in the database's SQL editor, then redeploy so the new variables apply.

**Starting from a database the Express backend set up?** Its Task table is what migration 0001 creates, so mark that as done, then add accounts. Migration 0002 deletes the existing tasks, since they have no owner, and Express can't write to the database afterwards:

```bash
uv run alembic stamp 0001
uv run alembic upgrade head
```

## Endpoints

| Method | Path | Does |
|---|---|---|
| GET | `/api/health` | Checks the database answers (503 if not) |
| POST | `/api/auth/register` | Creates an account (201), returns `{ token, user }` |
| POST | `/api/auth/login` | Returns `{ token, user }` |
| POST | `/api/auth/demo` | A new demo account with sample tasks (201) |
| GET | `/api/auth/me` | The signed-in user |
| GET | `/api/tasks?priority=&assignee=` | Lists tasks, newest first |
| GET | `/api/tasks/assignees` | Everyone with a task, sorted |
| GET | `/api/tasks/{id}` | One task |
| POST | `/api/tasks` | Creates a task (201) |
| PUT | `/api/tasks/{id}` | Changes only the fields sent |
| DELETE | `/api/tasks/{id}` | Deletes a task |

Every `/api/tasks` route needs a token and works on the caller's own tasks only.

Every response has the same shape:

```json
{ "success": true, "data": { "id": "…", "title": "Set up CI", "progress": 40, "status": "todo" }, "message": null }
{ "success": false, "data": null, "message": "progress must be between 0 and 100" }
```

Validation errors are `400` with one readable message (FastAPI's default is `422` with a list), unknown tasks are `404 Task not found`, and unknown routes are `404 Route not found`, as in the Express API. A missing or bad token is `401`, a taken email `409`, and too many sign-in attempts `429`.

## Tests

```bash
uv run pytest                # in-memory SQLite, nothing to install
TEST_DATABASE_URL="postgresql://postgres@localhost:5432/teamapp_test" uv run pytest   # same tests on PostgreSQL
uv run ruff check . && uv run ruff format --check .
```

The tests cover the contract the frontend relies on (defaults, trimming, every validation rule, filters and ordering, partial updates, `null` handling, 404s, unknown routes and CORS) and the accounts: hashing, sign-in errors, forged, expired and orphaned tokens, one user never reaching another's tasks, demo accounts and their cleanup, and rate limits.

## Layout

```
app/
  main.py      app factory, CORS, routers, rate limiter
  config.py    settings from the environment; accepts Prisma-style DATABASE_URLs
  db.py        engine and the per-request session
  security.py  password hashing, JWTs, the signed-in-user dependency
  ratelimit.py sliding-window rate limit for the sign-in routes
  models.py    User and Task tables (Task keeps Prisma's camelCase columns and enum types)
  schemas.py   request and response models
  services.py  database queries
  routers.py   HTTP routes
  errors.py    keeps every error in the { success, data, message } shape
migrations/    Alembic: 0001 the Task table (matches Prisma's), 0002 users and task owners
tests/
```
