#!/usr/bin/env bash
# Run database migration against Supabase Postgres
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATION="$SCRIPT_DIR/../supabase/migrations/001_initial_schema.sql"

if [ -z "${DATABASE_URL:-}" ]; then
  if [ -f "$SCRIPT_DIR/../.env" ]; then
    export $(grep -v '^#' "$SCRIPT_DIR/../.env" | grep DATABASE_URL | xargs)
  fi
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "Error: Set DATABASE_URL in .env or environment"
  echo "Example: postgresql://postgres:PASSWORD@db.txsvllmhonsststpqbxw.supabase.co:5432/postgres"
  exit 1
fi

echo "Running migration: $MIGRATION"
psql "$DATABASE_URL" -f "$MIGRATION"
echo "Migration complete."
