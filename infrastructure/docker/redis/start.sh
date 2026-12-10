#!/bin/sh
set -eu

case "$REDIS_PASSWORD" in
    ''|*[!0-9a-fA-F]*)
        echo "REDIS_PASSWORD must be a hexadecimal string" >&2
        exit 1
        ;;
esac
if [ "${#REDIS_PASSWORD}" -lt 32 ]; then
    echo "REDIS_PASSWORD must have at least 32 hexadecimal characters" >&2
    exit 1
fi

umask 077
printf 'requirepass %s\n' "$REDIS_PASSWORD" > /tmp/gowhere-redis.conf
exec redis-server /tmp/gowhere-redis.conf --appendonly "${REDIS_APPENDONLY:-yes}" --maxmemory "${REDIS_MAXMEMORY:-128mb}" --maxmemory-policy noeviction
