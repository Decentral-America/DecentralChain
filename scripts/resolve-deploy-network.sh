#!/usr/bin/env bash
# Prints the network a service deploy targets. There is no default: the network is either the
# manual dispatch input or named by the tag, <service>/<network>/vMAJOR.MINOR.PATCH.
# Anything else is refused (a tag without a network used to deploy to mainnet).
#
# Usage: resolve-deploy-network.sh <service>
# Env: GITHUB_EVENT_NAME, GITHUB_REF (set by Actions), INPUT_NETWORK (workflow_dispatch)
set -euo pipefail

die() { echo "::error::resolve-deploy-network: $*" >&2; exit 1; }
SERVICE="${1:?usage: resolve-deploy-network.sh <service>}"

case "${GITHUB_EVENT_NAME:-}" in
  workflow_dispatch) NETWORK="${INPUT_NETWORK:-}" ;;
  push)
    TAG_RE="^refs/tags/${SERVICE}/(testnet|stagenet|mainnet)/v[0-9]+\.[0-9]+\.[0-9]+([-+][0-9A-Za-z.-]+)?$"
    [[ "${GITHUB_REF:-}" =~ ${TAG_RE} ]] \
      || die "'${GITHUB_REF:-}' names no network: tag ${SERVICE}/<testnet|stagenet|mainnet>/vX.Y.Z"
    NETWORK="${BASH_REMATCH[1]}"
    ;;
  *) die "unsupported event '${GITHUB_EVENT_NAME:-}'" ;;
esac

case "${NETWORK}" in
  testnet|stagenet|mainnet) echo "${NETWORK}" ;;
  *) die "unknown network '${NETWORK}'" ;;
esac
