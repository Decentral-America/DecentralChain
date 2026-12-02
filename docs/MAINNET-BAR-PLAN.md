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
- **Validators: 4.** Matches the four-node testnet, tolerates one faulty or offline validator under the BFT
  rule (n ≥ 3f + 1), and is small enough to run on four plain VPSes.
- **Seed nodes (peers): the same four hosts**, each listing the other three as `known-peers`; no separate seed
  tier. Peer addresses go in `decentralchain-stagenet.conf` only after the hosts exist.
- **Seed phrases and wallet passwords:** one per validator, generated at provisioning time, stored only in the
  secret manager the infra repo already uses (never in a repo, a ticket, a log or a chat). The infra owner
  holds access; the genesis config receives public addresses and keys only.
- **Topology: plain VPSes created from code (Terraform in the infra repo) and destroyed after the soak**, one
  region, no shared state with testnet or mainnet, no mainnet peers, no mainnet keys.

### Reason
The simplest topology that still exercises multi-validator consensus, is disposable, and keeps secrets out of
version control. Kubernetes or a shared cluster would couple stagenet to testnet's blast radius.

### Consequences
- ECO-2109 generates the genesis from four public keys supplied at provisioning time.
- Teardown (`terraform destroy`) is allowed only on resources created for stagenet by that code.
