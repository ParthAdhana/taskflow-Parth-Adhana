# TaskFlow

A full-stack task management application with authentication, projects, and tasks.

---

## 1. Overview

TaskFlow lets users register, log in, create projects, and manage tasks within those projects. Tasks support statuses, priorities, assignees, and due dates. Projects are visible to their owner and to any user assigned to at least one task within them.

**Tech stack:**
- **Backend:** Node.js + Express + TypeScript
- **Frontend:** React 18 + TypeScript + Vite
- **Database:** PostgreSQL 16
- **Auth:** JWT (24h expiry, bcrypt cost 12)
- **Styling:** Tailwind CSS + Radix UI primitives
- **State:** TanStack Query v5 (optimistic UI for task status changes)
- **Logging:** Pino
- **Validation:** Zod (backend: v3, frontend: v4)
- **Infrastructure:** Docker Compose + nginx

---

## 2. Architecture Decisions

**Node.js over Go:** Choosen Node.js over Go due to my previous work experience in the runtime environment. Open to switch to Go .

**Raw SQL over ORM:** All database queries use the `pg` driver directly. This makes the SQL explicit and reviewable, avoids ORM magic, and produces more predictable query plans. The PATCH endpoints build dynamic SET clauses by iterating over an allowlist of field names — only fields present in `req.body` are updated.

**Custom migration runner:** Rather than pulling in `golang-migrate` (wrong runtime) or configuring `node-pg-migrate`'s SQL file format, a small migration runner (~50 lines in `scripts/migrate.ts`) parses `-- migrate:up` / `-- migrate:down` sections from plain SQL files and tracks applied migrations in a `pgmigrations` table. This is explicit, dependency-free, and easy to audit.

**TanStack Query for state:** Server state and optimistic UI would have required significant boilerplate with useState/useEffect. TanStack Query's `onMutate`/`onError` rollback pattern gives clean optimistic updates with automatic cache invalidation. Optimistic updates are applied only for task status changes (`useUpdateTask` in `useTasks.ts`).

**Error handling convention:** All errors are thrown as `AppError(statusCode, message, fields?)` from `src/types/errors.ts`. The global `errorHandler` middleware formats them into JSON. Controllers never call `res.status().json()` directly for errors.

**Auth status distinction:**
- `401` — no valid token (missing, invalid, or expired JWT)
- `403` — valid token but wrong ownership (e.g. editing another user's project)

Controllers always check resource existence (`404`) before checking ownership (`403`).

**`DATABASE_URL` construction:** When running via Docker Compose, `DATABASE_URL` is assembled inside `entrypoint.sh` from the individual `POSTGRES_*` environment variables so the correct internal Docker hostname (`db`) is used. It is not set directly in `.env`.

**`VITE_API_URL` is build-time:** This variable is baked into the frontend bundle at build time by Vite. The browser calls `localhost:8080` directly — not through Docker's internal networking.

**Intentional omissions:**
- No pagination (would add `LIMIT/OFFSET` + `Link` headers)
- No WebSockets (would use SSE or socket.io)
- No drag-and-drop (Kanban bonus)
- No refresh token rotation (24h access token is acceptable for MVP)

---

## 3. Database Schema

Migrations live in `backend/migrations/` and run automatically on startup.

### `users`
| Column | Type | Constraints |
|---|---|---|
| `id` | `UUID` | PK, `gen_random_uuid()` |
| `name` | `VARCHAR(255)` | NOT NULL |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE |
| `password` | `VARCHAR(255)` | NOT NULL (bcrypt hash) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` |

### `projects`
| Column | Type | Constraints |
|---|---|---|
| `id` | `UUID` | PK, `gen_random_uuid()` |
| `name` | `VARCHAR(255)` | NOT NULL |
| `description` | `TEXT` | nullable |
| `owner_id` | `UUID` | FK → `users.id` ON DELETE CASCADE |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` |

Index: `idx_projects_owner_id`

### `tasks`
| Column | Type | Constraints |
|---|---|---|
| `id` | `UUID` | PK, `gen_random_uuid()` |
| `title` | `VARCHAR(255)` | NOT NULL |
| `description` | `TEXT` | nullable |
| `status` | `task_status` ENUM | `todo` \| `in_progress` \| `done`, default `todo` |
| `priority` | `task_priority` ENUM | `low` \| `medium` \| `high`, default `medium` |
| `project_id` | `UUID` | FK → `projects.id` ON DELETE CASCADE |
| `assignee_id` | `UUID` | FK → `users.id` ON DELETE SET NULL, nullable |
| `due_date` | `DATE` | nullable |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` |

Indexes: `idx_tasks_project_id`, `idx_tasks_assignee_id`, `idx_tasks_status`

### `pgmigrations` (internal)
Tracks which migration files have been applied. Managed automatically by the custom migration runner — do not modify manually.

---

## 4. Running Locally

**Requirements:** Docker and Docker Compose only.

```bash
git clone https://github.com/your-name/taskflow
cd taskflow
cp .env.example .env          # edit JWT_SECRET at minimum
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend (React SPA) | http://localhost:3000 |
| API | http://localhost:8080 |
| Health check | http://localhost:8080/health |

On first run the API container's `entrypoint.sh` automatically runs migrations then seeds the database before the Express server starts. No manual steps are required.

To tear down including the database volume:
```bash
docker compose down -v
```

### Environment variables (`.env.example`)

```dotenv
# PostgreSQL — used by both the db container and the api container
POSTGRES_DB=taskflow
POSTGRES_USER=taskflow
POSTGRES_PASSWORD=taskflow_secret

# API
JWT_SECRET=change_this_to_a_long_random_secret_in_production
PORT=8080
NODE_ENV=development

# Frontend — baked into the Vite bundle at build time
VITE_API_URL=http://localhost:8080
```

`DATABASE_URL` is **not** set in `.env`. When running via Docker Compose it is constructed inside `entrypoint.sh` from the `POSTGRES_*` vars using the Docker-internal hostname `db`. When running the backend outside Docker, set it explicitly (see below).

### Running outside Docker

```bash
# Backend
cd backend
npm install
DATABASE_URL=postgres://taskflow:taskflow_secret@localhost:5432/taskflow \
  JWT_SECRET=any_local_secret \
  npm run dev

# Frontend (separate terminal)
cd frontend
npm install
VITE_API_URL=http://localhost:8080 npm run dev   # served on :5173
```

---

## 5. Running Migrations

Migrations run automatically when the API container starts. No manual steps are required in the Docker workflow.

To run manually against a local (non-Docker) database:

```bash
cd backend
DATABASE_URL=postgres://taskflow:taskflow_secret@localhost:5432/taskflow npm run migrate
```

To run the seed independently:

```bash
cd backend
DATABASE_URL=postgres://taskflow:taskflow_secret@localhost:5432/taskflow npm run seed
```

Migration files are in `backend/migrations/`. Each file contains a `-- migrate:up` section and a `-- migrate:down` section. The runner in `scripts/migrate.ts` executes only unapplied files (tracked in the `pgmigrations` table) in filename order.

---

## 6. Test Credentials

The seed script (run automatically on first startup) creates a user you can log in with immediately, along with a sample project containing three tasks at different statuses.

```
Email:    test@example.com
Password: password123
```

The seed is idempotent — it uses `ON CONFLICT DO NOTHING`, so re-running it will not duplicate data.

---

## 7. API Reference

### Base URL

All endpoints are served from `http://localhost:8080`. Responses are JSON. Authenticated endpoints require:

```
Authorization: Bearer <token>
```

---

### Auth

#### `POST /auth/register`

Create a new account. Returns a JWT valid for 24 hours.

**Request**
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "password123" }
```

Validation: `name` required; `email` must be a valid email; `password` minimum 8 characters.

**Response `201`**
```json
{
  "token": "<jwt>",
  "user": { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com", "created_at": "..." }
}
```

#### `POST /auth/login`

**Request**
```json
{ "email": "jane@example.com", "password": "password123" }
```

**Response `200`**
```json
{
  "token": "<jwt>",
  "user": { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com", "created_at": "..." }
}
```

All other endpoints require `Authorization: Bearer <token>`.

---

### Projects

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/projects` | any user | Projects the current user owns or has a task assigned within |
| `POST` | `/projects` | any user | Create a new project |
| `GET` | `/projects/:id` | any user | Project details + all tasks |
| `PATCH` | `/projects/:id` | owner only | Update name and/or description |
| `DELETE` | `/projects/:id` | owner only | Delete project and all its tasks (CASCADE) |
| `GET` | `/projects/:id/members` | any user | List all users (for assignee picker) |

**POST /projects**
```json
// Request
{ "name": "My Project", "description": "Optional" }
// Response 201 — project object
```

**GET /projects/:id** — returns the project merged with a `tasks` array. Each task includes `assignee_name` via a LEFT JOIN.

**GET /projects/:id/members** — returns all registered users (name-ordered), intended for the assignee picker in the task form.
```json
// Response 200
{
  "members": [
    { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com" }
  ]
}
```

> Note: This returns all system users (MVP assumption for small teams). A production implementation would scope membership to explicit project invites.

---

### Tasks

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/projects/:id/tasks` | any user | List tasks — supports `?status=` and `?assignee=` filters |
| `POST` | `/projects/:id/tasks` | any user | Create task |
| `PATCH` | `/tasks/:id` | any user | Partial update (all fields optional) |
| `DELETE` | `/tasks/:id` | project owner only | Delete task |

**POST /projects/:id/tasks**
```json
// Request — description, assignee_id, due_date are optional; status is always "todo" on creation
{
  "title": "Write API docs",
  "description": "Document all endpoints",
  "priority": "medium",
  "assignee_id": "uuid",
  "due_date": "2026-04-30"
}
// Response 201 — task object with assignee_name resolved
```

**PATCH /tasks/:id** — all fields optional; only present fields are written to the database.
```json
{
  "title": "Updated title",
  "status": "done",
  "priority": "high",
  "assignee_id": "uuid",
  "due_date": "2026-05-01"
}
```

Pass `"assignee_id": null` to unassign. Pass `"due_date": null` to clear the due date.

---

### System

**GET /health** — no auth required.
```json
{ "status": "ok" }
```

---

### Error responses

```json
// 400 Validation error
{ "error": "validation failed", "fields": { "email": "Invalid email" } }

// 400 Duplicate email on register
{ "error": "validation failed", "fields": { "email": "already in use" } }

// 401 Unauthenticated
{ "error": "unauthorized" }

// 401 Wrong credentials on login
{ "error": "invalid email or password" }

// 403 Forbidden (valid token, wrong owner)
{ "error": "forbidden" }

// 404 Not found
{ "error": "not found" }

// 500 Unhandled server error
{ "error": "internal server error" }
```

---

## 8. Directory Structure

```
taskflow/
├── docker-compose.yml          # Orchestrates db (postgres:16), api (:8080), web (:3000)
├── .env.example
│
├── backend/
│   ├── Dockerfile
│   ├── entrypoint.sh           # Runs migrate → seed → server on container start
│   ├── package.json
│   ├── tsconfig.json
│   ├── migrations/
│   │   ├── 1_create-users.sql
│   │   ├── 2_create-projects.sql
│   │   └── 3_create-tasks.sql
│   ├── scripts/
│   │   ├── migrate.ts          # Custom migration runner (~50 lines)
│   │   └── seed.ts             # Idempotent seed (ON CONFLICT DO NOTHING)
│   └── src/
│       ├── index.ts            # Entry point — creates server, starts listening
│       ├── app.ts              # Express factory — registers middleware + routes
│       ├── config.ts           # Validates required env vars at startup (fail-fast)
│       ├── db.ts               # pg.Pool singleton
│       ├── logger.ts           # Pino logger instance
│       ├── routes/
│       │   ├── auth.ts
│       │   ├── projects.ts
│       │   └── tasks.ts
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   ├── projects.controller.ts
│       │   └── tasks.controller.ts
│       ├── models/
│       │   ├── user.model.ts
│       │   ├── project.model.ts
│       │   └── task.model.ts
│       ├── middleware/
│       │   ├── auth.ts         # requireAuth — verifies JWT, attaches req.user
│       │   └── errorHandler.ts # Global AppError → JSON formatter
│       └── types/
│           └── errors.ts       # AppError class
│
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css           # CSS variables (--primary, --border, etc.)
        ├── api/                # Typed axios wrappers (one file per resource)
        ├── context/
        │   └── AuthContext.tsx # user + token state, localStorage init
        ├── hooks/
        │   ├── useProjects.ts  # TanStack Query hooks for project CRUD
        │   └── useTasks.ts     # TanStack Query hooks; optimistic update on status change
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   ├── ProjectsPage.tsx
        │   └── ProjectDetailPage.tsx
        ├── components/
        │   ├── layout/         # Navbar, ProtectedRoute
        │   ├── projects/       # ProjectCard, CreateProjectModal
        │   ├── tasks/          # TaskCard, TaskList, TaskFormPanel, TaskFilters
        │   └── ui/             # Primitives: Button, Input, Select, Modal,
        │                       #             Badge, Spinner, EmptyState
        ├── types/              # Shared TypeScript interfaces (Project, Task, User)
        └── utils/              # cn() helper, auth localStorage helpers
```

---

## 9. What I'd Do With More Time

**Testing:** No automated tests were written. I'd add integration tests for all auth and task CRUD endpoints using Jest + supertest against a dedicated test database that resets between runs. Frontend component tests would use Vitest + React Testing Library.

**Pagination:** `GET /projects` and `GET /projects/:id/tasks` return all records. I'd add `?page=&limit=` with cursor-based pagination for tasks and `Link` header navigation.

**Scoped membership:** `GET /projects/:id/members` currently returns all users in the system (MVP assumption for small teams). A production implementation would have an explicit project membership table with invite flows and role-based permissions per project.

**Error messages:** Frontend error boundaries are minimal. I'd add a React error boundary component and more granular per-component error states rather than page-level failures.

**Token refresh:** The 24h JWT means users get silently logged out mid-session. A refresh token flow stored in an `httpOnly` cookie would fix this without exposing the token to JavaScript.

**Soft deletes:** Projects and tasks are currently hard-deleted. A `deleted_at` column would allow recovery and provide a better audit trail.

**Assignee picker in UI:** The task form currently omits the assignee field to avoid scope creep. It would use `GET /projects/:id/members` to populate a searchable user dropdown backed by `react-hook-form` + Radix Select.

**Input sanitization:** The API validates types and presence but does not sanitize for XSS. Adding DOMPurify on the frontend for any user-generated content rendered as HTML would be important before production.

**WebSocket / SSE:** Real-time task updates would allow multiple collaborators to see status changes without polling.
