# Team Task Manager

Full-stack web app for creating projects, assigning tasks, and tracking progress with **Admin** and **Member** role-based access.

## Live demo

> Deploy to Railway and add your live URL here after deployment.

## Features

- **Authentication** — Sign up, log in, JWT sessions
- **Projects & teams** — Create projects, invite members by email, assign Admin/Member roles
- **Tasks** — Create, assign, update status (To Do / In Progress / Done), due dates
- **Dashboard** — Task counts by status, overdue tasks, your assigned tasks, recent activity
- **RBAC** — Admins manage members and project settings; members work on assigned tasks

## Tech stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, Vite, React Router        |
| Backend  | Node.js, Express 5, Prisma          |
| Database | PostgreSQL                          |
| Auth     | JWT + bcrypt                        |
| Deploy   | [Railway](https://railway.app)      |

## Quick start (local)

### Prerequisites

- Node.js 20+
- Docker (for local PostgreSQL) or a PostgreSQL instance

### 1. Start database

```bash
docker compose up -d
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/team_task_manager"
JWT_SECRET="your-local-dev-secret-at-least-32-chars"
PORT=3001
```

### 3. Install & run

```bash
npm run install:all
npm run db:push --prefix backend
npm run dev:api
```

In a second terminal:

```bash
npm run dev:web
```

Open **http://localhost:5173** (API proxied to port 3001).

## API overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/dashboard` | Dashboard stats |
| GET/POST | `/api/projects` | List / create projects |
| GET/PATCH/DELETE | `/api/projects/:id` | Project CRUD |
| GET/POST | `/api/projects/:id/members` | Team members |
| GET/POST | `/api/projects/:id/tasks` | Tasks |
| PATCH/DELETE | `/api/projects/:id/tasks/:taskId` | Update / delete task |

All routes except auth require `Authorization: Bearer <token>`.

## Deploy on Railway

1. Push this repo to **GitHub**.
2. Create a new project on [Railway](https://railway.app) → **Deploy from GitHub repo**.
3. Add a **PostgreSQL** plugin to the project.
4. In your **app service** variables, set:
   - `DATABASE_URL` — reference from the Postgres service (`${{Postgres.DATABASE_URL}}`)
   - `JWT_SECRET` — long random string (e.g. `openssl rand -hex 32`)
   - `PORT` — Railway sets this automatically
5. Railway uses `railway.toml` to build the frontend and start the API (which also serves the built UI).
6. After deploy, open the generated URL and sign up.

### Production build (manual)

```bash
npm run install:all
npm run build
cd backend && npx prisma db push && npm start
```

The app serves the React build from the same origin in production.

## Demo video checklist

1. Sign up two users (admin + teammate)
2. Create a project and invite the teammate by email
3. Create tasks, assign, change status
4. Show dashboard (overdue, stats)
5. Show Member vs Admin permissions

## Project structure

```
├── backend/          # Express API + Prisma
├── frontend/         # React SPA
├── docker-compose.yml
├── railway.toml
└── README.md
```

## License

MIT
