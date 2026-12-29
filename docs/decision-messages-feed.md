# Decision: the Messages feature (announcements, account events, price alerts)

Ticket: ECO-2732 · Date: 2026-12-29 · Status: **proposed, not approved**

Approver: the owner, Nalyd Costa (Dylan). Approval is a PR review approval on the change that
adds this document. Until then ECO-2733, ECO-2734 and ECO-2770 should treat it as a draft.

Publisher procedures are in
[runbook-announcement-publishing.md](./runbook-announcement-publishing.md).

## Decision

The Messages page shows two separate things, and a third that feeds the second:

1. **Announcements**: a static, signed feed per network, verified in the browser against public
   keys built into the exchange.
2. **Account events**: derived in the browser from the node, the matcher and, where it exists,
   websocket-api. No new server component.
3. **Price alerts**: conditions stored and evaluated in the browser.

Nothing here needs an account, a message server or a database.

## What exists today

| Source | What it gives | Limits found in the code |
|---|---|---|
| `apps/exchange/src/pages/Messages.tsx` | Three hard-coded examples under a "not live" notice | No data source |
| `apps/exchange/src/contexts/EventContext.tsx` | In-page publish/subscribe with event names such as `dex:order:filled` | `EventProvider` is not mounted and nothing outside the file emits or subscribes. It is not an event source |
| websocket-api `topic://transactions?type=…&address=…`, published by blockchain-postgres-sync | Confirmed transactions, live | See "Gaps in the websocket stream" below |
| websocket-api `topic://state…` | Data-entry changes of an address | Not an account event in the sense of this document |
| `useTransactionStream` with `TransactionNotificationsMonitor` | A toast for incoming transfers while the app is open | Kept in memory only; inherits the gaps below |
| Node `GET /transactions/address/{address}/limit/{limit}` | The address's recent transactions, with `applicationStatus`; pages with `after` | Polling |
| data-service `/transactions/transfer`, `/mass-transfer`, `/lease` | Search with a `recipient` filter | `/transactions/all` filters by sender only, so incoming events need one query per type |
| Matcher `GET /orderbook/{address}` and `/activeOnly` | The account's orders with `status` and `filled` | Needs the signed `Timestamp` and `Signature` headers, valid for one day |
| data-service `/v0/candles/{amountAsset}/{priceAsset}` | Traded prices, already used for the 24 h figures | An untraded hour has no price |

### Gaps in the websocket stream

These are why the websocket stream is not the source of truth. They are recorded here and are
not fixed by ECO-2732.

- Mainnet has no websocket endpoint. Only the development and testnet env files set
  `VITE_WS_URL`.
- A lease is published to its sender only, so the recipient of a lease is not told.
- Value received through an invoke-script transaction or an Ethereum-style transaction is not
  published to the recipient.
- A mass transfer reaches every recipient's topic, but `recipient` in the payload is only the
  first one and there is no amount. `useIncomingTransactions` compares `recipient` with the own
  address, so the other recipients are dropped.
- A failed script is published as `script_execution_failed`, but `useTransactionStream` tests for
  `failed`, so it is shown as confirmed.
- Rollbacks publish nothing, and nothing is replayed after a reconnect.

## Announcements

### Feed document

One JSON file per network. The signature covers the whole file, not single entries: a signature
per entry cannot show that an entry was withdrawn, or that the host served an old list. The key
id and signature the ticket asks for are therefore carried once, on the feed, and cover every
field of every entry.

```json
{
  "format": "DCCFEED1",
  "chainId": "!",
  "sequence": 1,
  "issuedAt": 1798502400000,
  "validUntil": 1801094400000,
  "keyId": "test-vector",
  "announcements": [
    {
      "id": "hello-1",
      "title": "Hello",
      "body": "Test entry.",
      "link": "",
      "severity": "info",
      "published": 1798502400000,
      "expires": 1801094400000
    }
  ],
  "signature": "<base58, 64 bytes>"
}
```

All fields are required. All times are Unix milliseconds, UTC.

| Field | Rule |
|---|---|
| `format` | Exactly `DCCFEED1` |
| `chainId` | The network byte: `?` mainnet, `!` testnet, `S` stagenet |
| `sequence` | Integer from 1; higher in every new publication |
| `issuedAt`, `validUntil` | `validUntil` is after `issuedAt` and at most 30 days after it |
| `keyId` | `[a-z0-9-]{1,32}`, naming a key pinned for this network |
| `announcements` | 0 to 50 entries, newest first |
| `id` | `[a-z0-9-]{1,64}`, unique in the feed, never reused for different content |
| `title` | 1 to 120 characters, plain text |
| `body` | 1 to 2000 characters, plain text |
| `link` | Empty, or an `https` URL whose host is `decentralchain.io` or a subdomain of it, without user info |
| `severity` | `info`, `warning` or `critical` |
| `published`, `expires` | `expires` is after `published` |

The file is at most 256 KiB. The client rejects the whole file, not single entries, when any rule
fails, when a field is unknown or missing, when a number is not a safe integer, or when a string
holds an unpaired surrogate (UTF-8 encoding would replace it and change what was signed).

### Bytes that are signed

JSON text is only the transport. The client rebuilds these bytes from the parsed values and
verifies the signature over them. Integers are unsigned big-endian. `str(x)` is a 4-byte length
followed by the UTF-8 bytes of `x`, without any Unicode normalisation.

```text
"DCCFEED1"            8 bytes ASCII (domain separation and format version)
chainId               1 byte
sequence              8 bytes
issuedAt              8 bytes
validUntil            8 bytes
str(keyId)
count                 2 bytes
count times, in the order of the array:
  str(id) str(title) str(body) str(link)
  severity            1 byte: info 0, warning 1, critical 2
  published           8 bytes
  expires             8 bytes
```

The signature is the chain's Curve25519 signature (`signBytes` and `verifySignature` of
`@decentralchain/ts-lib-crypto`), base58. A format change means a new `format` value and a new
prefix.

### Test vector

For the feed above, signed with the public seed `public test seed, never pin this key` and 64 zero
bytes as the signing randomness (a real signer uses random bytes, so its signatures differ):

```text
public key  5giX71LWFcfxzLQyMrjc5cGBkWcjtxFcENeqt7WVnLsz
bytes (106) 4443434645454431210000000000000001000001a2bf18c000000001a3599788000000000b746573742d766563746f7200010000000768656c6c6f2d310000000548656c6c6f0000000b5465737420656e7472792e0000000000000001a2bf18c000000001a359978800
signature   59U2Tu52TSRoWpNhLp68ximgZfbJb2Yh2HQ5Fks69u2oPAWkaZrJmKoLRty4itBS5JS91xNyyrcEQXcX132jDwwP
```

### Hosting

A static host separate from the exchange build, so publishing does not deploy the exchange:

| Network | URL |
|---|---|
| mainnet | `https://announcements.decentralchain.io/mainnet/feed.json` |
| testnet | `https://announcements.decentralchain.io/testnet/feed.json` |
| stagenet | `https://announcements.decentralchain.io/stagenet/feed.json` |

The host does not exist yet; creating it is an owner action. It must send
`Access-Control-Allow-Origin: *` and `Cache-Control: max-age=60`. The production CSP already
allows `https://*.decentralchain.io`; the list in `apps/exchange/vite.config.ts` names hosts one by
one and needs this one.

Each `apps/exchange/src/configs/<network>.json` gets:

```json
"announcements": {
  "url": "",
  "keys": []
}
```

where a key is `{ "id": "testnet-a", "publicKey": "<base58>" }`. An empty `url` or `keys` turns
announcements off. They stay empty for a network until its host and keys exist.

The exchange fetches on start, every 10 minutes while open, and when the Messages page is opened.

### Publisher key

- One key pair per network per role. A dedicated key: it never signs transactions or orders and
  its address holds nothing.
- Holder: the owner, for all three networks. Adding a second publisher is an owner decision.
- Two keys are pinned per network, the **active** one and a **standby** one stored apart from it.
- Pins are the `keys` list above, compiled into that network's build. A key of one network is
  never pinned on another, and `chainId` is signed.
- **Rotation**: pin the new key, release, then switch signing to it. Remove the old key in a
  later release.
- **Revocation**: only an exchange release that removes the key. The feed cannot revoke a key,
  because whoever stole one could then revoke the good one.

### Replay, removal and failure

The client keeps the last accepted file and its `sequence` for each network.

- It accepts a file only if the signature verifies with a pinned key, `chainId` matches the build,
  `validUntil` is in the future, `issuedAt` is at most 10 minutes in the future, and `sequence` is
  higher than the stored one, or equal with identical signed bytes.
- An accepted file replaces the list. **Removal** is publishing a higher sequence without the
  entry. Entries past `expires` are hidden.
- A rejected or unreachable feed changes nothing. The stored file is shown until its
  `validUntil`, then no announcements are shown, with a note that they could not be refreshed.
- If the key that signed the stored file is no longer pinned, the stored file and sequence are
  discarded. This undoes a high sequence published with a stolen key.

Accepted risk: a first-time visitor can be served any file that is still within `validUntil`,
including one with a withdrawn entry. The 30 day limit bounds this.

## Account events

Events are generated only for the signed-in account on the selected network.

| Event | Source | Condition | Event id |
|---|---|---|---|
| Incoming transfer | Node address transactions | Transfer or mass transfer with the account as recipient, or an invoke that pays it | `in:<txId>` |
| Incoming lease, lease cancelled | Node address transactions | Lease to the account, or cancel of such a lease | `lease:<txId>` |
| Order filled | Matcher order history | `filled` rose, or status became `Filled` | `order:<orderId>:<filled>` |
| Order cancelled | Matcher order history | Status became `Cancelled` | `order:<orderId>:cancelled` |
| Failed transaction | Node address transactions | Sender is the account and `applicationStatus` is not `succeeded` | `fail:<txId>` |

- The node is the source of truth on every network. Where `wsUrl` is set, a websocket message only
  triggers an immediate refetch; its payload is not used to build the event.
- Poll every 30 seconds while the app is open. On opening, page back with `after` to the last seen
  transaction, at most 5 pages of 100, and say so if older events were skipped.
- On the first run for an address and network, record the current position and create no events
  for history.
- Orders need the matcher signature. When it has expired, the page asks the user to sign in again
  and keeps the last snapshot, so changes are reported afterwards rather than lost.
- A transaction the node refused at broadcast never reaches the chain. The screen that sent it
  reports that error; it is not an account event.
- ECO-2734 must check against a live node that the address endpoint returns invoke payments to a
  recipient, and against the matcher that the order history route and statuses are as above.

## Price alerts

An alert is `{ id, amountAsset, priceAsset, direction, price, createdAt, enabled }` with
`direction` `above` or `below` and `price` a decimal string in price-asset units.

- Price: the close of the latest traded candle from data-service. With no trade in the last 24
  hours there is no price and the alert does not fire.
- Evaluated every 60 seconds while the app is open.
- It fires when the price **crosses** the target: the previous observation was on the other side
  and the current one is at or past it. The first observation never fires.
- It fires once and is then disabled until the user enables it again.
- At most 50 alerts per address and network.

## Read state and storage

Browser `localStorage`, on this device only:

| Key | Content |
|---|---|
| `dcc.announcements.v1.<chainId>` | Last accepted feed file (public, shared by all accounts) |
| `dcc.messages.v1.<chainId>.<address>` | Read announcement ids, last 200 events with their read flag, last seen transaction, order snapshot, price alerts |

Read state is keyed by address and network, so two accounts or two networks never share it. No
seed, private key or signature is written. Unreadable or full storage is treated as empty and must
not break the page. Read state and alerts do not move between devices, and clearing site data
removes them.

## Limit: browser-only alerts

Account events and price alerts fire **only while the app is open** in a browser. There is no
service worker, push or e-mail. A price that crosses a target and returns while the app is closed
is missed. Account events are recovered from history at the next opening, within the paging limit.
The Messages page and the alert form must say this to the user.

## Options not taken

- **Signed entries without a signed feed**: cannot detect withdrawal or an old list.
- **Feed inside the exchange build**: every announcement and withdrawal would be a deploy.
- **A message server with push**: stores who watches what, needs operating, and is not needed for
  the testnet sign-off.
- **Announcements on chain (data entries)**: public and permanent, costs a fee per publication,
  and ties the publisher to a funded account.
- **Websocket or data-service as the event source**: see the gaps above.

## Work this leaves

- ECO-2733: feed encoder, verifier and signer tool, config keys, the announcements list.
- ECO-2734: account events and read state.
- ECO-2770: price alerts.
- Not covered by a ticket seen here: the websocket stream gaps above.
