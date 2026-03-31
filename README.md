# TaskForge

TaskForge is a production-ready task management SaaS starter built with Next.js App Router, Tailwind CSS, Express, PostgreSQL, and Prisma ORM. It includes JWT auth with refresh tokens, task CRUD, categories, reminders, a drag-and-drop Kanban board, admin access control, Docker support, and GitHub Actions CI.

## Stack

- Frontend: Next.js 14 App Router, Tailwind CSS, TypeScript, `dnd-kit`, `react-hook-form`, `zod`
- Backend: Node.js, Express, Prisma ORM, JWT, Winston logging
- Database: PostgreSQL
- DevOps: Docker Compose, GitHub Actions

## Features

- JWT access tokens with rotating refresh-token cookies
- Real-time email verification for both registration and sign-in using SMTP-delivered 6-digit codes
- Google OAuth sign-in for instant verified account creation and sign-in
- Optional passkey sign-in with fingerprint, face unlock, Windows Hello, or device PIN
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

- `User`: account profile, role, active status, and email verification state
- `Category`: per-user categories with color and description
- `Task`: title, description, board status, priority, due date, reminder timestamp, ordering, category relation
- `RefreshToken`: hashed rotating refresh tokens with expiry, revoke time, IP, and user-agent metadata
- `AuthChallenge`: hashed 6-digit verification codes plus pending signup data for register/login flows, with expiry, resend cooldown tracking, and attempt counts

## API Routes

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-code`
- `POST /api/auth/resend-code`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Passkeys

- `POST /api/passkeys/registration/options`
- `POST /api/passkeys/registration/verify`
- `POST /api/passkeys/authentication/options`
- `POST /api/passkeys/authentication/verify`
- `GET /api/passkeys`
- `DELETE /api/passkeys/:id`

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

To enable live email verification, also set SMTP credentials in [backend/.env](/D:/project/backend/.env). A Gmail setup looks like this:

```env
APP_NAME="TaskForge"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-google-app-password"
EMAIL_FROM="TaskForge <your-email@gmail.com>"
VERIFICATION_CODE_TTL_MINUTES=10
VERIFICATION_RESEND_COOLDOWN_SECONDS=30
VERIFICATION_MAX_ATTEMPTS=5
```

If you use Gmail, create an App Password first. Google documents that flow here: [Google App Passwords](https://support.google.com/accounts/answer/185833).

To enable Google OAuth, also set these values:

```env
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

And in [frontend/.env.local](/D:/project/frontend/.env.local):

```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

To enable passkeys and fingerprint sign-in, set these backend values too:

```env
WEBAUTHN_RP_NAME="TaskForge"
WEBAUTHN_RP_ID="localhost"
WEBAUTHN_ORIGINS="http://localhost:3000"
PASSKEY_CHALLENGE_TTL_MINUTES=5
```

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

## Authentication Flow

### Registration

1. User submits first name, last name, email, and password.
2. TaskForge emails a 6-digit verification code in real time.
3. No permanent user account is created yet.
4. After the code is verified, the user record is created and marked as verified.
5. The user is then sent to the sign-in flow.

### Login

1. User enters email and password.
2. If the account is already verified, TaskForge emails a sign-in code.
3. After that code is verified, the JWT session is created and the user is signed in.

### Google Sign-In

1. User clicks `Continue with Google`.
2. Google verifies the account directly.
3. TaskForge creates or reuses the local user and starts the JWT session immediately.

### Passkeys

1. User signs in normally once with password/email code or Google.
2. From the dashboard, the user registers a passkey on the current device.
3. On later visits, the user can click `Sign in with passkey`.
4. The browser prompts for fingerprint, face unlock, Windows Hello, device PIN, or a synced passkey.
5. After successful verification, TaskForge creates the JWT session immediately.

## Demo Accounts

- Admin: `admin@taskforge.dev` / `Admin@12345`
- User: `user@taskforge.dev` / `User@12345`

These seeded accounts are already marked as verified so they can still complete the email-code login flow immediately.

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
- Email verification codes are hashed before storage and expire automatically.
- Passkey public keys and counters are stored server-side for WebAuthn verification.
- The frontend keeps access tokens in memory and relies on secure refresh cookies for session renewal.
- Registration and login both require a successful email-code verification before a JWT session is created.
- The build was linted and typechecked locally. If your environment blocks worker-process spawning, `next build` may need to run outside the sandbox.
