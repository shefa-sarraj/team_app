# Team Task Board

**A Kanban-style task board for small teams,** with a React frontend and a REST API built on Express and Prisma.

![React](https://img.shields.io/badge/React-1B2A4A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-1B2A4A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Express](https://img.shields.io/badge/Express-1B2A4A?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-1B2A4A?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-1B2A4A?style=flat-square&logo=postgresql&logoColor=4169E1)

**Live demo:** [team-app-three-sigma.vercel.app](https://team-app-three-sigma.vercel.app). Each visitor gets their own board, saved in their browser.

## Features

- Dashboard layout: a sidebar with the team, a stats row and a **To do** / **In progress** / **Done** board
- Stats: tasks done, a flow bar of how work splits across columns, average progress, in progress, due this week and overdue
- Create, edit and delete tasks with title, description, assignee, priority, progress and due date
- Progress bar on every task; dropping a task on **Done** completes it
- Drag and drop tasks between columns, with overdue tasks highlighted
- Filter by person from the sidebar (with open-task counts) and by priority
- Light and dark theme toggle, confirm dialogs and toast messages
- Validated REST API with consistent responses and error handling

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | List tasks (supports filters) |
| GET | `/api/tasks/assignees` | List assignees |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

## Getting started

**Backend**

```bash
cd backend
cp .env.example .env   # set DATABASE_URL to your PostgreSQL database
npm install
npx prisma migrate dev
npm run dev
```

**Frontend**

```bash
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in a `.env` file to point the frontend at your backend (for example `http://localhost:4000`). Without it, the app runs on its own and keeps tasks in the browser.

**Browser storage**

With no `VITE_API_BASE_URL`, the board keeps tasks in the browser (localStorage): it starts with sample tasks, and every visitor's changes stay on their own device. The live demo runs this way. When an API URL is set but the API can't be reached, the board falls back to the same mode. Set `VITE_DEMO_MODE=true` to use browser storage even when an API URL is set.

## Project structure

```
src/                 React app (board, tasks, filters, common UI)
backend/src/         Express app: routes, controllers, services, validations
backend/prisma/      Prisma schema and migrations
```

---

Made by [Shefa Al-Sarraj](https://github.com/shefa-sarraj)