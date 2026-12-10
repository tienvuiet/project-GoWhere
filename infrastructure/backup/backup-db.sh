#!/usr/bin/env bash
set -euo pipefail
umask 077

backup_dir=${1:?Usage: backup-db.sh BACKUP_DIRECTORY}
mkdir -p -- "$backup_dir"
work=$(mktemp -d "$backup_dir/.dump.XXXXXXXX")
trap 'rm -f -- "$work/data.dump" "$work/data.dump.sha256"; rmdir -- "$work"' EXIT

docker compose exec -T postgres sh -eu -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec pg_dump -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom
' > "$work/data.dump"
test -s "$work/data.dump"
(cd "$work" && sha256sum data.dump > data.dump.sha256)

name="gowhere-$(date -u +%Y%m%dT%H%M%SZ)-${work##*.}"
mv -T -- "$work" "$backup_dir/$name"
trap - EXIT
printf '%s\n' "$backup_dir/$name"
