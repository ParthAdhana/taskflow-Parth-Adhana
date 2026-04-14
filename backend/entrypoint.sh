#!/bin/sh
set -e

# Construct DATABASE_URL from individual vars if not already set.
# This ensures the correct host (db) is used even if Docker Compose
# variable substitution doesn't propagate DATABASE_URL correctly.
if [ -z "$DATABASE_URL" ]; then
  export DATABASE_URL="postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}"
fi

echo "==> Running database migrations..."
node dist/scripts/migrate.js

echo "==> Running seed..."
node dist/scripts/seed.js || echo "==> Seed skipped (already applied)"

echo "==> Starting server..."
exec node dist/src/index.js
