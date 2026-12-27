# Putting Planora online with Render

[Render](https://render.com) builds Planora from the GitHub repository and runs it on its own computers.

## How it works

On your computer, `docker compose` runs three containers. On Render, Planora uses two parts:

| Part | What it does |
|---|---|
| `planora` (web service) | The backend, which also serves the website |
| `planora-db` (PostgreSQL) | The database |

Keeping the website and the API in one service gives them one address, so logins and live chat work without extra settings.

| File | Purpose |
|---|---|
| [render.yaml](../render.yaml) | The Blueprint: tells Render what to create, like `docker-compose.yml` does for Docker |
| [deploy/render/Dockerfile](../deploy/render/Dockerfile) | Builds the website and the backend into one image |
| [deploy/render/start.sh](../deploy/render/start.sh) | Updates the database tables, creates the first admin and starts the server |

## First deployment

1. In the Render dashboard, open **Blueprints** and choose **New Blueprint Instance**.
2. Connect GitHub if asked, and pick the `task-management-system` repository.
3. Check that both parts show the **free** plan.
4. Fill in the two values Render asks for:
   - `SEED_ADMIN_EMAIL`: the first admin's email address
   - `SEED_ADMIN_PASSWORD`: a strong password with at least 8 characters, including an uppercase letter, a lowercase letter, a number and one of `@$!%*?&`
5. Apply the Blueprint and wait until `planora` is live. The first build takes several minutes.
6. Open the address shown on the `planora` page and sign in.
7. In the service's **Environment** page, delete `SEED_ADMIN_PASSWORD` and `SEED_ADMIN_EMAIL`. They are not needed again.

After that, every merge into `main` updates the online app.

## Limits of the free plan

Plans change, so check Render's website for the current rules.

- **Sleep:** the app sleeps when nobody uses it, and the next visit takes longer while it wakes up.
- **Uploaded files:** files on the server's disk are lost when the app sleeps, restarts or is updated. To keep them, set the four `AWS_*` settings from `backend/.env.example` to store files in Amazon S3.
- **Database:** free databases expire after a limited time. Save a copy or move to a paid plan before then.
- **Email:** sending through Gmail may be blocked on free services. Admins can still add people, because the temporary password is shown on screen. The "forgot password" email will not arrive.

## If something goes wrong

Open the `planora` service and read **Logs**.

| Message | What to do |
|---|---|
| `SEED_ADMIN_PASSWORD must be at least 8 characters...` | Choose a stronger password in **Environment** and deploy again |
| `Can't reach database server` | Check that `planora-db` is available and in the same region as `planora` |
