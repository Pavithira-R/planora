#!/bin/sh
# Starts Planora on Render: update the database, create the first admin, run the server.
set -e

# Links in emails point to the app's own address, which Render provides
export FRONTEND_URL="${FRONTEND_URL:-$RENDER_EXTERNAL_URL}"

node_modules/.bin/prisma migrate deploy

# Existing accounts are never changed, so this is safe on every start
if [ -n "$SEED_ADMIN_EMAIL" ]; then
  node dist/seed/seed.js
fi

# The server doesn't need the admin's password
unset SEED_ADMIN_EMAIL SEED_ADMIN_PASSWORD SEED_ADMIN_NAME

# exec lets the server receive the stop signal directly
exec node dist/server.js
