# Team Task Board

**A Kanban-style task board for small teams,** with accounts, a React frontend and a REST API built twice: in **Python** (FastAPI + SQLAlchemy, the full version with sign-in) and in **Node.js** (Express + Prisma, the first version without accounts).

![React](https://img.shields.io/badge/React-1B2A4A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-1B2A4A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Express](https://img.shields.io/badge/Express-1B2A4A?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-1B2A4A?style=flat-square&logo=prisma&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-1B2A4A?style=flat-square&logo=fastapi&logoColor=009688)
![Python](https://img.shields.io/badge/Python-1B2A4A?style=flat-square&logo=python&logoColor=FFD43B)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-1B2A4A?style=flat-square&logo=postgresql&logoColor=4169E1)
[![FastAPI backend](https://github.com/shefa-sarraj/team_app/actions/workflows/backend-fastapi.yml/badge.svg)](https://github.com/shefa-sarraj/team_app/actions/workflows/backend-fastapi.yml)

**Live demo:** [team-app-three-sigma.vercel.app](https://team-app-three-sigma.vercel.app). Press **Try the demo** for a sample board with no sign-up, or create an account.

**Live API (FastAPI):** [team-app-api.vercel.app/docs](https://team-app-api.vercel.app/docs). Interactive docs on Vercel with a Neon PostgreSQL database: call `POST /api/auth/demo`, press **Authorize** and paste the token to try every endpoint.

## Features

- Accounts: sign up, sign in and sign out; each user sees and changes only their own tasks
- **Try the demo**: a fresh account with sample tasks for every visitor, deleted after 24 hours
- Dashboard layout: a sidebar with the team, a stats row and a **To do** / **In progress** / **Done** board
- Stats: tasks done, a flow bar of how work splits across columns, average progress, in progress, due this week and overdue
- Create, edit and delete tasks with title, description, assignee, priority, progress and due date
- Progress bar on every task; dropping a task on **Done** completes it
- Drag and drop tasks between columns, with overdue tasks highlighted
- Filter by person from the sidebar (with open-task counts) and by priority
- Light and dark theme toggle, confirm dialogs and toast messages
- Validated REST API with consistent responses and error handling
- Passwords hashed with Argon2, JWT sessions, rate-limited sign-in

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account, returns a token |
| POST | `/api/auth/login` | Sign in, returns a token |
| POST | `/api/auth/demo` | A new demo account with sample tasks |
| GET | `/api/auth/me` | The signed-in user |
| GET | `/api/tasks` | List tasks (supports filters) |
| GET | `/api/tasks/assignees` | List assignees |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

The task routes need an `Authorization: Bearer <token>` header and only reach the caller's own tasks. The `/api/auth` routes are in the FastAPI backend only.

## Getting started

The FastAPI backend is the one with accounts, and the one the frontend is built for. The Express backend is the first version, kept as is: the same task routes without sign-in.

**Backend: FastAPI + SQLAlchemy**

```bash
cd backend-fastapi
cp .env.example .env   # set DATABASE_URL and JWT_SECRET
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 4000
```

Interactive docs at http://localhost:4000/docs. Tests: `uv run pytest`. More in [backend-fastapi/README.md](backend-fastapi/README.md).

**Backend: Express + Prisma (v1, no accounts)**

```bash
cd backend
cp .env.example .env   # set DATABASE_URL to its own PostgreSQL database
npm install
npx prisma migrate dev
npm run dev
```

Use it with a frontend from the [v1.0.0 release](https://github.com/shefa-sarraj/team_app/releases/tag/v1.0.0), which has no sign-in page.

**Frontend**

```bash
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in a `.env` file to point the frontend at the FastAPI backend (for example `http://localhost:4000`). The app then opens on the sign-in page. Without it, the app runs on its own, with no sign-in, and keeps tasks in the browser.

**Browser storage**

The board can also keep tasks in the browser (localStorage), with sample tasks to start: when there is no `VITE_API_BASE_URL`, when a visitor picks **Continue without an account** on the sign-in page, or for the rest of a visit if the API can't be reached. Set `VITE_DEMO_MODE=true` to always run this way.

## Project structure

```
src/                 React app: sign-in page, board, tasks, filters, common UI
backend/src/         Express app: routes, controllers, services, validations
backend/prisma/      Prisma schema and migrations
backend-fastapi/     FastAPI app: auth, routers, services, schemas, Alembic migrations, pytest tests
```

---

Made by [Shefa Al-Sarraj](https://github.com/shefa-sarraj)