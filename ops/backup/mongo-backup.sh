#!/usr/bin/env bash
# Nightly MongoDB backup for The Power Trainer (vps1).
# Streams a gzipped mongodump archive out of the running `mongodb` container.
# Credentials are read inside the container from its own env; nothing is logged.
set -Eeuo pipefail

CONTAINER="${MONGO_CONTAINER:-mongodb}"
DB_NAME="${MONGO_DB_NAME:-tptappdb}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/tpt-mongo}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

umask 077
mkdir -p "$BACKUP_DIR"
ts="$(date -u +%Y%m%dT%H%M%SZ)"
out="$BACKUP_DIR/${DB_NAME}-${ts}.archive.gz"
tmp="$out.partial"

trap 'rm -f "$tmp"' ERR

docker exec "$CONTAINER" sh -c \
  'exec mongodump --quiet --authenticationDatabase admin \
     --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" \
     --db "$1" --archive --gzip' _ "$DB_NAME" > "$tmp"

# Sanity check: a valid gzip stream of non-trivial size.
gzip -t "$tmp"
[ "$(stat -c %s "$tmp")" -gt 1024 ] || { echo "backup too small: $tmp" >&2; exit 1; }
mv "$tmp" "$out"

find "$BACKUP_DIR" -name "${DB_NAME}-*.archive.gz" -type f -mtime +"$RETENTION_DAYS" -delete

echo "backup ok: $out ($(du -h "$out" | cut -f1))"
