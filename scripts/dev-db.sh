#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PG_BIN="/usr/lib/postgresql/16/bin"
PG_DATA="$ROOT_DIR/.pgdata"
PG_SOCK="/tmp/harborstone-pg-run"
PG_LOG="/tmp/harborstone-pg.log"
PG_PORT="55432"

mkdir -p "$PG_SOCK"

case "${1:-status}" in
  start)
    if "$PG_BIN/pg_isready" -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
      echo "Host PostgreSQL active on 127.0.0.1:5432"
      exit 0
    fi
    if "$PG_BIN/pg_isready" -h 127.0.0.1 -p "$PG_PORT" >/dev/null 2>&1; then
      echo "Workspace PostgreSQL already running on 127.0.0.1:$PG_PORT"
      exit 0
    fi
    rm -f "$PG_SOCK/.s.PGSQL.$PG_PORT" "$PG_SOCK/.s.PGSQL.$PG_PORT.lock" "$PG_DATA/postmaster.pid"
    if [ ! -d "$PG_DATA/base" ]; then
      "$PG_BIN/initdb" -D "$PG_DATA" -U harborstone --auth=trust -E UTF8
    fi
    "$PG_BIN/pg_ctl" -D "$PG_DATA" -l "$PG_LOG" -o "-p $PG_PORT -k $PG_SOCK" start
    "$PG_BIN/createdb" -h 127.0.0.1 -p "$PG_PORT" -U harborstone harborstone_dev 2>/dev/null || true
    ;;
  stop)
    "$PG_BIN/pg_ctl" -D "$PG_DATA" stop
    ;;
  status)
    "$PG_BIN/pg_isready" -h 127.0.0.1 -p "$PG_PORT"
    ;;
  *)
    echo "Usage: $0 {start|stop|status}"
    exit 1
    ;;
esac
