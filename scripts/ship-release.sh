#!/usr/bin/env bash
set -euo pipefail
umask 077

environment=${1:?Usage: ship-release.sh ENV COMMIT ARCHIVE}
commit=${2:?Commit required}
archive=${3:?Archive required}
case "$environment" in staging|production) ;; *) exit 2 ;; esac
[[ "$commit" =~ ^[0-9a-f]{40}$ && -s "$archive" ]]
[[ "${VPS_HOST:?Set VPS_HOST}" =~ ^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$ ]]
[[ "${VPS_USER:?Set VPS_USER}" =~ ^[a-z_][a-z0-9_-]*$ ]]
ssh_files=$(mktemp -d)
trap 'rm -f -- "$ssh_files/id" "$ssh_files/known_hosts"; rmdir -- "$ssh_files"' EXIT
printf '%s\n' "${SSH_PRIVATE_KEY:?Set SSH_PRIVATE_KEY}" > "$ssh_files/id"
printf '%s\n' "${SSH_KNOWN_HOSTS:?Set SSH_KNOWN_HOSTS}" > "$ssh_files/known_hosts"

root="/opt/gowhere/$environment"
ssh -i "$ssh_files/id" -o IdentitiesOnly=yes -o UserKnownHostsFile="$ssh_files/known_hosts" \
  -o StrictHostKeyChecking=yes -o BatchMode=yes -o ConnectTimeout=15 -T "$VPS_USER@$VPS_HOST" \
  "set -eu; umask 077; incoming=\$(mktemp -d '$root/releases/incoming.XXXXXXXX');
   tar -xzf - -C \"\$incoming\";
   exec bash \"\$incoming/scripts/deploy.sh\" '$environment' '$commit' \"\$incoming\"" < "$archive"
