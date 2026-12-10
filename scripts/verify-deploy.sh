#!/usr/bin/env bash
set -euo pipefail

base_url=${1:?Usage: verify-deploy.sh BASE_URL [LOOPBACK_HOST]}
curl_options=(--silent --show-error --connect-timeout 5 --max-time 10)
if [[ -n ${2:-} ]]; then
  curl_options+=(--resolve "$2:443:127.0.0.1")
fi

curl "${curl_options[@]}" --fail "$base_url/healthz" >/dev/null
status=$(curl "${curl_options[@]}" --fail "$base_url/api/v1/status")
grep -Eq '"status"[[:space:]]*:[[:space:]]*"UP"' <<<"$status"
page=$(curl "${curl_options[@]}" --fail "$base_url/account")
grep -Fq '<div id="root"></div>' <<<"$page"
[[ $(curl "${curl_options[@]}" -o /dev/null -w '%{http_code}' "$base_url/api/v1/auth/me") == 401 ]]
[[ $(curl "${curl_options[@]}" -o /dev/null -w '%{http_code}' "$base_url/actuator/prometheus") == 404 ]]
echo "GoWhere HTTP smoke checks passed"
