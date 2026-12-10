#!/usr/bin/env bash
# Run: bash scripts/resolve-deploy-network.test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
S=scripts/resolve-deploy-network.sh
fail() { echo "FAIL: $*" >&2; exit 1; }
tag() { GITHUB_EVENT_NAME=push GITHUB_REF="refs/tags/$2" INPUT_NETWORK='' bash "$S" "$1" 2>/dev/null; }
dispatch() { GITHUB_EVENT_NAME=workflow_dispatch GITHUB_REF=refs/heads/main INPUT_NETWORK="$1" bash "$S" bps 2>/dev/null; }

for net in testnet stagenet mainnet; do
  [[ "$(tag bps "bps/${net}/v1.2.3")" == "${net}" ]] || fail "tag ${net}"
  [[ "$(dispatch "${net}")" == "${net}" ]] || fail "dispatch ${net}"
done
for ref in bps/v1.2.3 bps/prod/v1.2.3 scanner/mainnet/v1.2.3 bps/mainnet/latest bps/mainnet; do
  if tag bps "${ref}" >/dev/null; then fail "accepted tag ${ref}"; fi
done
for bad in '' prod Mainnet; do
  if dispatch "${bad}" >/dev/null; then fail "accepted input '${bad}'"; fi
done
if GITHUB_EVENT_NAME=schedule GITHUB_REF=refs/heads/main INPUT_NETWORK=mainnet bash "$S" bps >/dev/null 2>&1; then
  fail "accepted a schedule event"
fi

for svc in admin-dashboard bps data-service exchange scanner websocket-api; do
  f=".github/workflows/deploy-${svc}.yml"
  grep -q "resolve-deploy-network.sh ${svc}" "$f" || fail "$f does not use the mapping"
  for net in testnet stagenet mainnet; do
    grep -q "^          - ${net}$" "$f" || fail "$f: no ${net} option"
    grep -qF -- "- '${svc}/${net}/v*.*.*'" "$f" || fail "$f: no ${net} tag trigger"
  done
  if grep -nE "\|\| '(mainnet|testnet)' \}\}|NETWORK=\"(mainnet|testnet)\"|network=(mainnet|testnet)\"" "$f"; then
    fail "$f still falls back to a network (see above)"
  fi
done
echo "PASS resolve-deploy-network"
