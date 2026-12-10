#!/usr/bin/env bash
set -euo pipefail
umask 077

environment=${1:?Usage: deploy.sh ENV EXPECTED_SHA RELEASE_DIRECTORY}
commit=${2:?Expected commit required}
case "$environment" in staging|production) ;; *) exit 2 ;; esac
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || exit 2

root="/opt/gowhere/$environment"
incoming=$(realpath -e -- "${3:?Release directory required}")
[[ "$incoming" == "$root/releases/incoming."* && $(dirname -- "$incoming") == "$root/releases" ]] || exit 2
env_file="$root/.env.$environment"
[[ -r "$env_file" ]] || { echo "Missing $env_file" >&2; exit 1; }

exec 9>"$root/.deploy.lock"
flock -w 900 9

host=$(sed -n 's/^PUBLIC_HOST=//p' "$env_file" | tr -d '\r')
[[ "$host" =~ ^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$ ]] || {
  echo "Set PUBLIC_HOST to the unquoted TLS DNS name" >&2
  exit 1
}

compose() (
  local directory=$1
  shift
  cd "$directory"
  local release_commit frontend backend
  [[ $(wc -l < release.env) -eq 3 ]] || return 1
  release_commit=$(sed -n 's/^RELEASE_SHA=//p' release.env)
  frontend=$(sed -n 's/^FRONTEND_IMAGE=//p' release.env)
  backend=$(sed -n 's/^BACKEND_IMAGE=//p' release.env)
  [[ "$release_commit" =~ ^[0-9a-f]{40}$ ]] || return 1
  [[ "$frontend" =~ ^ghcr\.io/[a-z0-9._/-]+/frontend@sha256:[0-9a-f]{64}$ ]] || return 1
  [[ "$backend" =~ ^ghcr\.io/[a-z0-9._/-]+/backend@sha256:[0-9a-f]{64}$ ]] || return 1
  export FRONTEND_IMAGE="$frontend" BACKEND_IMAGE="$backend"
  local args=(--project-name "gowhere-$environment" --env-file "$env_file" -f docker-compose.prod.yml)
  if [[ "$environment" == staging ]]; then
    args+=(-f infrastructure/compose/docker-compose.staging.yml)
  fi
  docker compose "${args[@]}" "$@"
)

verify() {
  bash "$1/scripts/verify-deploy.sh" "https://$host" "$host"
}

previous=""
if [[ -L "$root/current" ]]; then
  previous=$(realpath -e -- "$root/current")
  [[ $(dirname -- "$previous") == "$root/releases" ]] || exit 1
fi

[[ $(sed -n 's/^RELEASE_SHA=//p' "$incoming/release.env") == "$commit" ]]
compose "$incoming" config --quiet
release="$root/releases/$commit-${incoming##*.}"
mv -T -- "$incoming" "$release"

rollback() {
  local exit_code=$?
  trap - ERR
  if [[ -n "$previous" ]]; then
    if [[ "$switch_started" == false ]] && verify "$previous"; then
      echo "Release stopped before replacing the verified application" >&2
    elif compose "$previous" up -d --wait --wait-timeout 180 --no-deps --force-recreate backend frontend gateway &&
        verify "$previous"; then
      echo "Rolled back and verified $previous" >&2
    else
      echo "Automatic rollback failed. Inspect Compose logs for $previous." >&2
    fi
  else
    compose "$release" stop gateway frontend backend || true
    echo "First deployment failed. Database volumes were preserved." >&2
  fi
  exit "$exit_code"
}

# A failed pull leaves the existing release running.
compose "$release" pull postgres redis backend frontend gateway
switch_started=false
trap rollback ERR
compose "$release" up -d --wait --wait-timeout 180 postgres redis
compose "$release" run --rm --no-deps -T migration
switch_started=true
compose "$release" up -d --wait --wait-timeout 180 --no-deps backend frontend gateway

verified=false
for attempt in {1..10}; do
  if verify "$release"; then
    verified=true
    break
  fi
  sleep 3
done
[[ "$verified" == true ]]
link=$(mktemp -d "$root/.link.XXXXXXXX")
ln -s "$release" "$link/current"
mv -Tf "$link/current" "$root/current"
trap - ERR
rmdir "$link"
echo "Verified $environment release $commit"
