# Decision: serving type-19 (CommitToGeneration) transactions through data-service and websocket-api

Ticket: ECO-2120 · Date: 2026-12-02 · Status: decided for the testnet sign-off

## Options
1. **Keep excluding type 19** (current): `EXCLUDED_TX_TYPES = [19]` in
   `apps/data-service/src/services/transactions/all/repo/sql/query.ts`. Rows are stored by the indexer (the `txs_19`
   table inherits `txs`) but no API returns them.
2. **Serve type 19**: add a per-type service and route in data-service, a typed model, and tests, then drop the
   exclusion.

## Decision
Option 1: keep excluding type 19 for the testnet sign-off.

## Reason
`services/transactions/all` resolves each row through a per-type service, and none exists for type 19, so lifting the
exclusion without a service would return rows with no handler (errors on the generic transaction listing). Building the
service is feature work with its own schema and consensus-field decisions and is not needed by any current client; the
data is still stored, so it can be served later without re-indexing.

## Consequences
- Wallets and explorers cannot list CommitToGeneration transactions via data-service yet; they remain visible on the
  node REST API.
- Revisit when a client needs them: add the service and route, then remove the exclusion in the same change.

## Related: websocket message cap
websocket-api now rejects inbound messages and frames larger than 64 KiB (`MAX_WS_MESSAGE_BYTES` /
`MAX_WS_FRAME_BYTES` in `apps/websocket-api/src/server.rs`). Legitimate client messages are small JSON
subscribe/unsubscribe/ping requests.
