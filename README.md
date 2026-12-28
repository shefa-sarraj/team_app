# Team Task Board

**A Kanban-style task board for small teams,** with a React frontend and a REST API built on Express and Prisma.

![React](https://img.shields.io/badge/React-1B2A4A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-1B2A4A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Express](https://img.shields.io/badge/Express-1B2A4A?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-1B2A4A?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-1B2A4A?style=flat-square&logo=postgresql&logoColor=4169E1)

**Live demo:** [team-app-three-sigma.vercel.app](https://team-app-three-sigma.vercel.app)

## Features

- Board with **To do**, **In progress** and **Done** columns
- Create, edit and delete tasks with title, description, assignee, priority and due date
- Drag and drop tasks between columns, with overdue tasks highlighted
- Filter tasks by status, priority and assignee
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

Set `VITE_API_BASE_URL` in a `.env` file to point the frontend at your backend (for example `http://localhost:4000`).

**Demo mode**

If the API can't be reached, the board switches to demo mode: it shows sample tasks and keeps your changes in the browser (localStorage), with a "Demo mode" badge in the header. Set `VITE_DEMO_MODE=true` to start in demo mode without calling the API.

## Project structure

```
src/                 React app (board, tasks, filters, common UI)
backend/src/         Express app: routes, controllers, services, validations
backend/prisma/      Prisma schema and migrations
```

---

Made by [Shefa Al-Sarraj](https://github.com/shefa-sarraj)