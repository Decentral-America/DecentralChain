# Runbook: publishing announcements

Format, signed bytes and client rules: [decision-messages-feed.md](./decision-messages-feed.md)
(ECO-2732, not yet approved).

**Not usable yet.** The signer tool and the client come with ECO-2733, and the feed host and keys
do not exist. This runbook fixes what they must do.

## Who publishes

The owner (Nalyd Costa). Nobody else holds a publisher key or write access to the feed host unless
the owner adds them and records it here.

Two things are needed to publish: the signing key and write access to the host. Keep them apart.
The key is never stored on the host, in the repository, in CI, in a chat or in an issue.

## Keys and backup

| Network | Key ids | Where the seed is kept | Backup | Signing machine |
|---|---|---|---|---|
| mainnet | `mainnet-a` active, `mainnet-b` standby | Offline, never on a networked machine | Two written copies of each seed in two places; active and standby never together | Offline; only the signed file leaves it |
| testnet | `testnet-a`, `testnet-b` | Owner's password manager | One offline copy of the standby seed | Owner's computer |
| stagenet | `stagenet-a`, `stagenet-b` | Owner's password manager | One offline copy of the standby seed | Owner's computer |

Every network and role has its own seed. Never reuse a wallet, node or deployer seed, and never
send funds to a publisher address.

### Create a key

1. On the signing machine, generate a seed with `randomSeed()` and take `publicKey(seed)`, both
   from `@decentralchain/ts-lib-crypto`.
2. Store and back up the seed as above, then restore it from the backup once and check that it
   gives the same public key.
3. Add `{ "id", "publicKey" }` to `announcements.keys` in that network's
   `apps/exchange/src/configs/<network>.json` through a reviewed pull request. The reviewer compares
   the public key with the value read from the signing machine.

## Publish

1. Download the live `feed.json` of the network. Its copy in the publisher's records is the
   reference; if the two differ, stop and treat it as a compromise.
2. Edit the entries. Use a new `id` for new content. Drop entries past `expires`.
3. Set `sequence` to the last published value plus 1, `issuedAt` to now, `validUntil` to at most 30
   days later, and `keyId`.
4. Sign with the signer tool (ECO-2733). It validates every rule, builds the signed bytes, calls
   `signBytes(seed, bytes)`, and verifies the result against the pinned public key before writing
   the file. It reads the seed from a prompt, never from a command-line argument.
5. Review the output: network, sequence, dates, every title, body and link.
6. Publish testnet or stagenet text there first when it is also meant for mainnet. Each network is
   signed separately with its own key.
7. Upload the file to the network's path.
8. Fetch the public URL, verify it with the signer tool, and look at the Messages page. Keep the
   published file in the publisher's records.

## Renew

Sign and publish the current entries again, with a new sequence and dates, **every 14 days**, also
when nothing changed. An empty list is published the same way. After `validUntil` the exchange
shows no announcements.

## Withdraw

Publish the next sequence without the entry, then verify as in step 8. To withdraw everything,
publish an empty list. Deleting or restoring an old file does **not** withdraw anything: clients
keep what they hold and reject lower sequences.

A client that has not loaded the new file still shows the entry, and a host that serves the old file
to a new visitor can do so until its `validUntil`. If the entry was harmful, also publish a
correction.

## Rotate a key (planned)

1. Create the new key and pin it beside the current ones. Release the exchange.
2. Wait at least 14 days, so open and cached builds pick up the release.
3. Sign with the new key (`keyId`), continuing the same sequence.
4. Remove the old key from the pins in a later release. Then destroy its seed and backups.

## Compromised or lost key

**Lost active key**: sign with the standby at once, then add a new standby as above.

**Stolen active key or unexpected file on the host**:

1. Take back write access to the host: rotate its credentials.
2. Publish a clean feed signed with the standby key, with a sequence higher than any seen,
   including the attacker's.
3. Release the exchange without the stolen key and with a new standby. This also makes clients
   discard anything the stolen key signed.
4. Record what was published and when, and tell users through the other channels.

Until that release is deployed, builds still trust the stolen key. If both keys are exposed, set
`announcements.url` to `""` and release.
