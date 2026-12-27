# Planora

[![Build and Test](https://github.com/Pavithira-R/task-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Pavithira-R/task-management-system/actions/workflows/ci.yml)

Planora is a web app for teams to plan projects, share out tasks and follow progress together, with live chat and notifications.

**Live site:** <https://planora.pavithira.dev> (also at <https://planora-aapo.onrender.com>)

The site runs on a free server that sleeps when nobody uses it, so the first visit can take up to a minute. Accounts are created by an administrator; the sign-up page sends a request for one.

## Features

- **Projects:** members, start and end dates, progress and overdue tasks at a glance
- **Tasks:** list, drag-and-drop board and calendar views, with priorities, due dates, assignees, labels and checklists
- **Teamwork:** comments, file attachments, a live chat for each project and instant notifications
- **Search:** find tasks, projects and people from anywhere with `Ctrl K`
- **Administration:** approve access requests, manage users and roles, and export reports as PDF
- **Light and dark mode**

### Who can do what

| Role | Can do |
|---|---|
| **Administrator** | Manage users and access requests, view all projects and tasks, create reports |
| **Project manager** | Create projects, add members, create and assign tasks |
| **Collaborator** | Work on assigned tasks: update their status, tick off checklists, comment and attach files |

## Built with

| Part | Technology |
|---|---|
| Website | React 19, Vite, Tailwind CSS |
| API | Node.js 24, Express, TypeScript, Socket.IO |
| Database | PostgreSQL, Prisma |
| Tests | Vitest, Testing Library, Supertest |
| Running it | Docker, nginx, GitHub Actions, Render |

## Run it on your computer

### With Docker

You only need [Docker](https://www.docker.com/). In the project folder:

```bash
cp .env.example .env
```

Fill in `POSTGRES_PASSWORD`, `JWT_SECRET` and `JWT_REFRESH_SECRET` in `.env`, then start the app:

```bash
docker compose up -d --build
```

Create the first administrator, using your own email and password:

```bash
docker compose exec -e SEED_ADMIN_EMAIL='you@example.com' -e SEED_ADMIN_PASSWORD='<strong password>' backend npm run seed:prod
```

Open <http://localhost> and sign in. The [Docker guide](docs/docker.md) explains each step.

### For development

You need Node.js 24 and PostgreSQL.

1. Start the API:

   ```bash
   cd backend
   npm install
   cp .env.example .env    # then fill in DATABASE_URL, JWT_SECRET and JWT_REFRESH_SECRET
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```

2. Create a file named `.env` in the `frontend` folder, so live chat and notifications can reach the API:

   ```env
   VITE_SOCKET_URL=http://localhost:5000
   ```

3. In a second terminal, start the website:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Open <http://localhost:5173>. The seed creates demo accounts for local use; they are listed in the [backend README](backend/README.md#default-seeded-users).

## Tests

Run these in `backend/` and in `frontend/`:

```bash
npm run lint
npm test
```

The backend tests don't need a database. GitHub runs the same checks, and builds the Docker images, on every pull request.

## Project structure

```text
backend/            API, database schema and API tests
frontend/           Website and its tests
deploy/render/      Files for running on Render
docs/               Guides and API notes
docker-compose.yml  Runs the whole app with Docker
render.yaml         Describes the app for Render
```

## Guides

- [Using Planora](docs/user-guide.md)
- [Running with Docker](docs/docker.md)
- [Putting it online with Render](docs/deploy-render.md)
- [Testing](docs/testing.md)
- [Backend details](backend/README.md)

With the app running, the API documentation is at `/api-docs`.

## Background

Planora began as TaskFlow, a team project for INTE 21323 at the University of Kelaniya. This version is built, with permission, on the team's [original repository](https://github.com/SarmaHK/task-management-system). The team is listed in the [backend README](backend/README.md#team--responsibilities).

Since then, [Pavithira Rajkumar](https://github.com/Pavithira-R) has continued it as Planora, adding:

- task checklists, labels, search and overdue alerts
- stronger security for sign-in, password resets, project access and chat
- automated tests and checks
- the Planora name and design clean-up
- a complete Docker setup and the online version
