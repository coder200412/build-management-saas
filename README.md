# TaskForge

TaskForge is a production-ready task management SaaS starter built with Next.js App Router, Tailwind CSS, Express, PostgreSQL, and Prisma ORM. It includes JWT auth with refresh tokens, task CRUD, categories, reminders, a drag-and-drop Kanban board, admin access control, Docker support, and GitHub Actions CI.

## Stack

- Frontend: Next.js 14 App Router, Tailwind CSS, TypeScript, `dnd-kit`, `react-hook-form`, `zod`
- Backend: Node.js, Express, Prisma ORM, JWT, Winston logging
- Database: PostgreSQL
- DevOps: Docker Compose, GitHub Actions

## Features

- JWT access tokens with rotating refresh-token cookies
- Role-based access control for `ADMIN` and `USER`
- Task create, update, delete, search, filtering, pagination, due dates, and reminders
- Category CRUD with task counts
- Drag-and-drop Kanban board with persisted ordering
- Admin console for user role/status management
- Helmet, CORS, rate limiting, validation, centralized error handling, and file logging

## Folder Structure

```text
.
|-- backend
|   |-- prisma
|   |   |-- schema.prisma
|   |   `-- seed.js
|   |-- scripts
|   |   `-- check.js
|   |-- src
|   |   |-- app.js
|   |   |-- server.js
|   |   |-- config
|   |   |   |-- database.js
|   |   |   |-- env.js
|   |   |   |-- jwt.js
|   |   |   `-- logger.js
|   |   |-- controllers
|   |   |-- middleware
|   |   |-- routes
|   |   |-- services
|   |   `-- utils
|   |-- .env
|   |-- .env.example
|   `-- Dockerfile
|-- frontend
|   |-- src
|   |   |-- app
|   |   |   |-- dashboard
|   |   |   |-- login
|   |   |   |-- register
|   |   |   |-- globals.css
|   |   |   `-- layout.tsx
|   |   |-- components
|   |   |   |-- auth
|   |   |   |-- dashboard
|   |   |   `-- ui
|   |   |-- hooks
|   |   |-- lib
|   |   `-- types
|   |-- .env.local
|   `-- Dockerfile
|-- .github
|   `-- workflows
|       `-- ci.yml
|-- .env
|-- docker-compose.yml
`-- README.md
```

## Database Schema

The Prisma schema lives in [backend/prisma/schema.prisma](/D:/project/backend/prisma/schema.prisma) and defines:

- `User`: account profile, role, active status, auth timestamps
- `Category`: per-user categories with color and description
- `Task`: title, description, board status, priority, due date, reminder timestamp, ordering, category relation
- `RefreshToken`: hashed rotating refresh tokens with expiry, revoke time, IP, and user-agent metadata

## API Routes

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Tasks

- `GET /api/tasks`
- `GET /api/tasks/:id`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `POST /api/tasks/reorder`
- `DELETE /api/tasks/:id`

Supported task query params:

- `page`, `limit`
- `search`
- `status`
- `priority`
- `categoryId`
- `dueFrom`, `dueTo`
- `sortBy`, `sortOrder`

### Categories

- `GET /api/categories`
- `GET /api/categories/:id`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `DELETE /api/categories/:id`

### Users (`ADMIN` only)

- `GET /api/users`
- `GET /api/users/:id`
- `PATCH /api/users/:id`
- `PATCH /api/users/:id/toggle-status`
- `DELETE /api/users/:id`

## Local Development

### 1. Start PostgreSQL

Make sure your local PostgreSQL instance is running and that the `postgres` user uses the password you provided. The local backend env file is already preconfigured in [backend/.env](/D:/project/backend/.env). Because the password starts with `@`, the database URL uses the encoded form `%40...`.

Create the database if it does not exist:

```powershell
psql -U postgres -c "CREATE DATABASE task_saas;"
```

### 2. Backend

```powershell
cd D:\project\backend
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

### 3. Frontend

```powershell
cd D:\project\frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000` and the API runs on `http://localhost:5000`.

## Demo Accounts

- Admin: `admin@taskforge.dev` / `Admin@12345`
- User: `user@taskforge.dev` / `User@12345`

## Docker Deployment

The root [docker-compose.yml](/D:/project/docker-compose.yml) is wired to the local `.env` file and starts PostgreSQL, the Express API, and the Next.js app.

```powershell
cd D:\project
docker compose up --build
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

## GitHub Actions

The workflow at [ci.yml](/D:/project/.github/workflows/ci.yml) does the following on pushes and pull requests:

- Installs backend dependencies and validates Prisma against PostgreSQL
- Runs backend syntax checks
- Installs frontend dependencies
- Runs frontend lint, typecheck, and production build

## Notes

- Backend logs are written to `backend/logs/`.
- Refresh tokens are hashed before storage.
- The frontend keeps access tokens in memory and relies on secure refresh cookies for session renewal.
- The build was linted and typechecked locally. If your environment blocks worker-process spawning, `next build` may need to run outside the sandbox.
