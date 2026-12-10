#!/usr/bin/env bash
set -euo pipefail

archive_dir=${1:?Usage: restore-db.sh ARCHIVE_DIRECTORY gowhere_restore_NAME}
target=${2:?A new target database is required}
[[ "$target" =~ ^gowhere_restore_[a-z0-9_]{1,40}$ ]] || {
  echo "Choose a new database named gowhere_restore_NAME" >&2
  exit 2
}

expected=$(awk 'NR == 1 {print $1}' "$archive_dir/data.dump.sha256")
actual=$(sha256sum "$archive_dir/data.dump" | cut -d ' ' -f 1)
[[ "$expected" =~ ^[0-9a-f]{64}$ && "$expected" == "$actual" ]]

docker compose exec -T postgres sh -eu -c '
  target=$1
  [ "$target" != "$POSTGRES_DB" ]
  export PGPASSWORD="$POSTGRES_PASSWORD"
  createdb -h 127.0.0.1 -U "$POSTGRES_USER" --template=template0 "$target"
  exec pg_restore -h 127.0.0.1 -U "$POSTGRES_USER" -d "$target" \
    --exit-on-error --single-transaction --no-tablespaces
' sh "$target" < "$archive_dir/data.dump"
echo "Restored archive to $target"
