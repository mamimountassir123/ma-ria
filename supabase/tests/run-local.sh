#!/usr/bin/env bash
# Runs the BHAR database migrations + RLS/privacy/moderation tests on a throwaway local PostgreSQL.
# Requires PostgreSQL 15+ binaries (initdb, pg_ctl, psql). PostGIS migration is skipped if PostGIS is absent.
set -euo pipefail
shopt -s nullglob
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DATA="$(mktemp -d /tmp/bhar-pg.XXXX)"
PORT="${PORT:-54329}"
RUNAS=""
if [ "$(id -u)" = "0" ]; then
  id bhartest >/dev/null 2>&1 || useradd -m bhartest
  chown -R bhartest "$DATA"; RUNAS="sudo -u bhartest"
  command -v sudo >/dev/null || RUNAS="su bhartest -c"
fi
run() { if [ -z "$RUNAS" ]; then "$@"; elif [ "$RUNAS" = "su bhartest -c" ]; then su bhartest -c "$*"; else $RUNAS "$@"; fi; }
run "$PGBIN/initdb" -D "$DATA" -U postgres -A trust >/dev/null
run "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp" -l "$DATA/log" start >/dev/null
trap 'run "$PGBIN/pg_ctl" -D "$DATA" stop -m fast >/dev/null; rm -rf "$DATA"' EXIT
sleep 1
PSQL="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create database bhar" postgres
$PSQL -d bhar -f "$HERE/auth_stub.sql"
for f in "$ROOT"/migrations/*.sql; do
  if grep -q "create extension if not exists postgis" "$f" && ! $PSQL -d bhar -tAc "select 1 from pg_available_extensions where name='postgis'" | grep -q 1; then
    echo "SKIP (PostGIS unavailable locally): $(basename "$f")"; continue
  fi
  if grep -q "storage\." "$f" && ! $PSQL -d bhar -tAc "select 1 from pg_namespace where nspname='storage'" | grep -q 1; then
    echo "SKIP (Supabase storage schema only): $(basename "$f")"; continue
  fi
  echo "APPLY $(basename "$f")"; $PSQL -d bhar -f "$f"
done
echo "SEED"; $PSQL -d bhar -f "$ROOT/seed.sql" >/dev/null
echo "TESTS"; $PSQL -d bhar -f "$HERE/rls_tests.sql" -o /dev/null 2>&1 | sed -n "s/.*NOTICE: *//p; /ERROR/p; /passed/p"
echo "TESTS MESAYED"; $PSQL -d bhar -f "$HERE/mesayed_tests.sql" 2>&1 | sed -n "s/.*NOTICE: *//p; /ERROR/p; /passed/p"
$PSQL -d bhar -f "$ROOT/rollbacks/20261208000001_spot_name_search.down.sql" >/dev/null
echo "ROLLBACK MESAYED"; $PSQL -d bhar -f "$ROOT/rollbacks/20261120000001_mesayed.down.sql" >/dev/null
$PSQL -d bhar -tAc "select count(*) from pg_tables where tablename in ('fishing_spots','cities')" | grep -qx 0
$PSQL -d bhar -f "$ROOT/migrations/20261120000001_mesayed.sql" >/dev/null && $PSQL -d bhar -f "$ROOT/migrations/20261208000001_spot_name_search.sql" >/dev/null && echo "OK rollback + re-apply"
echo "ALL DATABASE TESTS PASSED"
