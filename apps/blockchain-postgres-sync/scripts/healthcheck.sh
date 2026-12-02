#!/usr/bin/env bash
# Container healthcheck without curl (ECO-2122): GET http://127.0.0.1:<port><path> over bash's
# /dev/tcp and succeed only on "HTTP/1.x 200". Usage: healthcheck.sh [/health|/readiness]
# The port is BPS_METRICS_PORT, the variable the consumer actually reads (default 9090).
set -u
path="${1:-/health}"
port="${BPS_METRICS_PORT:-${METRICS_PORT:-9090}}"
exec 3<>"/dev/tcp/127.0.0.1/${port}" || exit 1
printf 'GET %s HTTP/1.0\r\nHost: localhost\r\nConnection: close\r\n\r\n' "${path}" >&3
IFS= read -r -t 4 status <&3 || exit 1
[[ "${status}" == HTTP/*' 200 '* ]]
