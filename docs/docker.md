# Running Planora with Docker

This guide explains what Docker does in this project and how to run the whole app (database, API and website) with one command. No earlier Docker knowledge is needed.

---

## What Docker does

An app only runs when the computer has the right things installed: the right Node.js version, the right packages, a database and the right settings. Docker packs the app together with everything it needs, so it runs the same way on your laptop and on a server.

| Word | Meaning | In Planora |
|---|---|---|
| **Dockerfile** | A recipe: the steps to pack an app | [backend/Dockerfile](../backend/Dockerfile), [frontend/Dockerfile](../frontend/Dockerfile) |
| **Image** | The packed result of a recipe. It never changes once built | Built by `docker compose up --build` |
| **Container** | A running copy of an image, like a small separate computer | `planora-db`, `planora-backend`, `planora-frontend` |
| **Compose** | One file that describes several containers and starts them together | [docker-compose.yml](../docker-compose.yml) |
| **Volume** | Storage that is kept when a container is removed or rebuilt | `db-data` (the database), `uploads` (attached files) |

### How the three containers work together

```text
Your browser
    │  http://localhost
    ▼
planora-frontend   nginx: serves the website and passes /api,
    │              /api-docs and the live chat on to the backend
    ▼
planora-backend    Node.js API: checks logins and rules, sends emails
    │
    ▼
planora-db         PostgreSQL database (reachable only by the backend)
```

Only the frontend is open to your browser. The backend and the database are reachable only by the other containers, on a private network that compose creates. Inside that network, containers find each other by their service name, which is why the backend's database address uses `db` as the host name.

### What happens when it starts

1. **planora-db** starts. The first time, it creates an empty database with the name, user and password from `.env`.
2. **planora-backend** waits until the database answers (the `healthcheck` in the compose file), creates or updates the tables (`prisma migrate deploy`) and starts the API.
3. **planora-frontend** starts nginx and the website is ready.

### What the backend recipe does

[backend/Dockerfile](../backend/Dockerfile) has two stages:

1. **Build stage:** start from a small Linux system with Node.js 24, install the exact package versions from `package-lock.json` (`npm ci`) and compile the TypeScript code.
2. **Final stage:** start again from a clean system and copy in only what is needed to *run* the app: production packages and the compiled code. The build tools stay behind, so the image is smaller.

The frontend recipe works the same way: Node.js builds the website, then only the finished files are copied into an nginx image.

---

## First run on your computer

### 1. Install and start Docker Desktop

Download Docker Desktop from the Docker website, install it and start it. Wait until it says the engine is running. Check it in a terminal:

```bash
docker --version
docker compose version
```

### 2. Create the settings file

In the project's top folder (where `docker-compose.yml` is), copy the example settings:

```bash
cp .env.example .env
```

Open `.env` and fill in:

- `POSTGRES_PASSWORD`: a password for the database. Use only letters and numbers.
- `JWT_SECRET` and `JWT_REFRESH_SECRET`: two *different* long random values. This command prints one; run it twice:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

The other settings are optional. `.env` holds passwords, so it is ignored by git and must never be committed.

### 3. Build and start everything

```bash
docker compose up -d --build
```

- `up` creates and starts the containers.
- `-d` runs them in the background, so the terminal stays free.
- `--build` builds the images first. The first build takes a few minutes; later builds reuse what has not changed.

Check that all three are running:

```bash
docker compose ps
```

### 4. Create the first admin account

This is needed once, on a new database:

```bash
docker compose exec -e SEED_ADMIN_EMAIL=you@example.com -e SEED_ADMIN_PASSWORD='Your$trongPass1' backend npm run seed:prod
```

`exec` runs a command inside the running `backend` container. The password must have at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character (`@$!%*?&`).

### 5. Open the app

Go to <http://localhost> and sign in with the admin account. The API documentation is at <http://localhost/api-docs/>.

---

## Everyday commands

Run these from the project's top folder.

| Task | Command |
|---|---|
| See which containers are running | `docker compose ps` |
| Follow the backend's log (Ctrl+C to stop following) | `docker compose logs -f backend` |
| Stop the app (data is kept) | `docker compose down` |
| Start it again | `docker compose up -d` |
| Rebuild after changing the code | `docker compose up -d --build` |
| Open a shell inside the backend container | `docker compose exec backend sh` |
| Open the database console | `docker compose exec db psql -U planora planora` |

**Deleting all data.** `docker compose down -v` also removes the volumes, so the database and every uploaded file are deleted for good. Only use it when you want a completely fresh start.

---

## Where the data lives

The database and uploaded files are stored in Docker volumes, not inside the containers. Containers can be stopped, removed and rebuilt (for example after a code change) without losing data. See the volumes with:

```bash
docker volume ls
```

---

## Troubleshooting

| Problem | What to do |
|---|---|
| `required variable POSTGRES_PASSWORD is missing a value` | `.env` is missing or `POSTGRES_PASSWORD` is empty. See step 2. |
| `port is already allocated` or the page does not open | Another program uses port 80. Set `APP_PORT=8080` in `.env`, run `docker compose up -d` and open <http://localhost:8080>. |
| The backend keeps restarting | Read its log with `docker compose logs backend`. A missing setting or a database problem is named there. |
| Changed `POSTGRES_PASSWORD` and now the backend cannot connect | The database keeps the password it was created with. Put the old password back, or delete the database with `docker compose down -v` (this deletes all data). |
| Emails are not arriving | Without `SMTP_USER` and `SMTP_PASS` no emails are sent; the backend log says so. Use a Gmail address with an app password. |
| Code changes do not show up | Images are not rebuilt automatically. Run `docker compose up -d --build`. |

---

## Development without Docker

For everyday coding, running the backend and frontend directly with `npm run dev` is faster, because changes appear without rebuilding images. See the [backend README](../backend/README.md). Docker is for running the app the way it runs on a server.
