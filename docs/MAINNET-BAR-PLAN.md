# Mainnet bar plan

Living plan for what must be true before DecentralChain mainnet is promoted. This file starts with the stagenet
decision (ECO-2107); the other gates are tracked in Jira (Epic "DCC: Testnet sign-off").

## D-1. What stagenet is (ECO-2107, decided 2026-12-02)

### Context
The launch plan says stagenet replays mainnet history; the repo defines stagenet as a fresh chain with address
scheme `S`, a placeholder genesis and no peers (`node-scala/node/decentralchain-stagenet.conf`).

### Options
1. **Replay node plus a fresh rehearsal chain** (recommended in the ticket).
2. A fresh chain only.
3. A mainnet clone only.

### Decision
**Option 1: two separate things, kept apart.**
- **Stagenet** stays what the repo already says: a fresh, disposable chain with chain id `S`, its own genesis and
  its own validators. It rehearses releases, upgrades, feature activations and operations.
- **Mainnet replay** is a separate procedure (ECO-2144): a node that replays real mainnet history to check that a
  candidate release reproduces mainnet state. It never shares keys, peers or a network with stagenet.

### Reason
- A fresh chain can be reset at will and needs no mainnet data, so it is safe to break during rehearsal.
- A pure clone cannot rehearse genesis, validator onboarding or activation heights, and would copy mainnet state
  (including addresses and balances) into a lower-trust environment.
- Replay answers a different question (does the new code agree with mainnet history?), so it needs its own gate
  rather than being folded into stagenet.

### Consequences
- ECO-2108 chooses stagenet seeds, validators and topology for a fresh chain.
- ECO-2109 generates the stagenet genesis and chain pins (chain id `S`).
- ECO-2144 builds the mainnet replay procedure; "N2" and "G-stagenet" in the old plan that required a replay on
  stagenet are satisfied by that procedure, not by stagenet itself.
- No mainnet keys or funds are used anywhere on stagenet.

## D-2. Stagenet seeds, validators and topology (ECO-2108, decided 2026-12-02)

### Decision
- **Validators: 4.** Matches the four-node testnet and tolerates one faulty or offline validator process under
  the BFT rule (n ≥ 3f + 1). It does not tolerate losing a machine: as on testnet, three validators share the
  one LKE worker.
- **Seed nodes (peers): the same four nodes**, each listing the other three as `known-peers`; no separate seed
  tier. Peer addresses go in `decentralchain-stagenet.conf` only after the hosts exist.
- **Seed phrases and wallet passwords:** one per validator, generated at provisioning time, stored only in the
  secret manager the infra repo already uses (never in a repo, a ticket, a log or a chat). The infra owner
  holds access; the genesis config receives public addresses and keys only.
- **Topology: the same as testnet, one Linode VPS plus an LKE cluster** (decided 2026-12-23, ECO-2491; replaces
  the four plain VPSes decided 2026-12-02). Created from code (Terraform in the infra repo) and destroyed after
  the soak, no shared state with testnet or mainnet, no mainnet peers, no mainnet keys. Sizes are recorded in the
  infra repo, `docs/decisions/2026-12-02-per-network-layout.md`.

### Reason
Stagenet rehearses testnet and mainnet operations, so it uses the deployment path those networks use. A
separate cluster, VPS and secrets keep it disposable and apart from testnet.

### Consequences
- ECO-2109 generates the genesis from four public keys supplied at provisioning time.
- Teardown (`terraform destroy`) is allowed only on resources created for stagenet by that code.

## D-3. GPL curve25519 and the public plugin jars (ECO-2116, analysis ready, counsel sign-off pending)

This is an engineering analysis, not legal advice. The decision itself belongs to counsel.

### Facts checked 2026-12-02
- `io.decentralchain:curve25519` 1.0.1 is GPL-3.0-only (`packages/jvm/curve25519`); node-scala ships notices for it
  (`THIRD_PARTY_NOTICES.md`, `META-INF/NOTICE`) and treats the Docker image and DEB as a combined work under GPL-3.0.
- The public repo `Decentral-America/infra` (visibility PUBLIC) tracks two plugin jars: `plugins/testnet/ext.jar`
  (dex-ext, 188 KB) and `plugins/testnet/grpc.jar` (dex-grpc, 4.9 MB), both built from commit `0767d2468ae8`.
- Neither jar contains curve25519 classes (no `curve25519`/`whispersystems` entries); they are loaded onto the same
  classpath as the node/matcher, which does link curve25519.
- The matcher and node source are public; the curve25519 source is public at the link above.

### Question for counsel
Whether jars that run in the same JVM as GPL-3.0 curve25519, but do not contain it, may stay public under their
current terms, or whether they (and the matcher distribution) must be offered under GPL-3.0 terms.

### Options
1. Keep the jars public and document the GPL notice and source offer next to them (lowest effort, depends on counsel
   accepting "same classpath, not bundled").
2. Remove the jars from the public repo (private artifact store or GHCR with access control) and publish only
   source and a build recipe. The jars are binary build outputs and need not live in git anyway.
3. Relicense the combined matcher plugins under GPL-3.0-compatible terms.

### Recommendation
Option 2 as the conservative default until counsel signs off, plus a `NOTICE` in the infra repo either way.

### Status
Counsel sign-off is human and not obtained. Ticket ECO-2116 returns to To Do with this analysis attached.
