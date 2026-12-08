#!/usr/bin/env bash
# Buat role + database PostgreSQL di mesin lokal (tanpa Docker).
# Jalankan: ./scripts/create-local-db.sh
# Butuh sudo (peer auth user postgres).

set -euo pipefail

PGPORT="${PGPORT:-54928}"
DB_USER="${DB_USER:-qorabook}"
DB_NAME="${DB_NAME:-qorabook}"
# Password dev — ganti di production
DB_PASS="${DB_PASS:-qorabook}"

if ! command -v psql >/dev/null; then
  echo "psql tidak ditemukan. Install postgresql-client." >&2
  exit 1
fi

echo "Port: $PGPORT | User: $DB_USER | Database: $DB_NAME"

sudo -u postgres psql -p "$PGPORT" -v ON_ERROR_STOP=1 <<SQL
SELECT format('Port aktif: %s', current_setting('port')) AS info;

DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASS}';
    RAISE NOTICE 'Role ${DB_USER} dibuat.';
  ELSE
    RAISE NOTICE 'Role ${DB_USER} sudah ada — password di-update.';
    ALTER ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASS}';
  END IF;
END
\$\$;

SELECT format(
  'CREATE DATABASE %I OWNER %I',
  '${DB_NAME}',
  '${DB_USER}'
) AS stmt
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '${DB_NAME}')\gexec

ALTER DATABASE ${DB_NAME} OWNER TO ${DB_USER};
GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};
SQL

# Hak di schema public (PostgreSQL 15+)
sudo -u postgres psql -p "$PGPORT" -d "$DB_NAME" -v ON_ERROR_STOP=1 <<SQL
GRANT ALL ON SCHEMA public TO ${DB_USER};
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO ${DB_USER};
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO ${DB_USER};
SQL

echo ""
echo "Selesai. DATABASE_URL:"
echo "postgres://${DB_USER}:${DB_PASS}@localhost:${PGPORT}/${DB_NAME}?sslmode=disable"