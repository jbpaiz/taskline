#!/usr/bin/env bash
set -euo pipefail

printf "\n== Taskline DB apply ==\n"

DB_URL="${DATABASE_URL:-${1:-}}"
if [[ -z "${DB_URL}" ]]; then
  echo "Error: DATABASE_URL not set. Provide it via env or as the first argument."
  echo "Usage: DATABASE_URL=postgresql://user:pass@host:5432/db ./scripts/apply_sql.sh"
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "Error: psql not found. Install the PostgreSQL client (e.g., sudo apt-get install -y postgresql-client)."
  exit 1
fi

# Force SSL for Supabase if not already present
if [[ "${DB_URL}" != *"sslmode="* ]]; then
  if [[ "${DB_URL}" == *"?"* ]]; then
    DB_URL="${DB_URL}&sslmode=require"
  else
    DB_URL="${DB_URL}?sslmode=require"
  fi
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCHEMA_FILE="${ROOT_DIR}/supabase/schema.sql"
POLICIES_FILE="${ROOT_DIR}/supabase/policies_prod.sql"
TEAMS_FILE="${ROOT_DIR}/supabase/teams.sql"

for f in "$SCHEMA_FILE" "$POLICIES_FILE" "$TEAMS_FILE"; do
  if [[ ! -f "$f" ]]; then
    echo "Error: Missing file $f"
    exit 1
  fi
done

PSQL_CMD=(psql "$DB_URL" -v ON_ERROR_STOP=1)

echo "Ensuring pgcrypto extension..."
"${PSQL_CMD[@]}" -c "create extension if not exists pgcrypto;"

echo "Applying schema.sql..."
"${PSQL_CMD[@]}" -f "$SCHEMA_FILE"

echo "Applying policies_prod.sql..."
"${PSQL_CMD[@]}" -f "$POLICIES_FILE"

echo "Applying teams.sql..."
"${PSQL_CMD[@]}" -f "$TEAMS_FILE"

echo "\nAll done."
