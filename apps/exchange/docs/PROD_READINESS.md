# Production Readiness Review

**Project:** DecentralChain Exchange (`apps/exchange`, package version 1.0.0)
**Date:** 2026-12-02 (December 2026)
**Verdict:** **Testnet: usable. Mainnet: NOT READY.**

This replaces the 2026-03-14 review. Its figures (67 tests, "no CSP", no lazy
routes, no favicon or meta tags, no E2E) are obsolete. Only what is listed below
as verified was re-checked for this revision; nothing else should be read as passing.

## CI evidence

- [CI run with coverage thresholds enforced (PR #164, 2026-12-02)](https://github.com/Decentral-America/DecentralChain/actions/runs/47001048761/job/143893469673)

For current results, check the latest run on `main` of these workflows:

| Gate | Workflow | Step |
|------|----------|------|
| Unit tests with enforced coverage thresholds | [`ci.yml`](../../../.github/workflows/ci.yml) | Exchange unit tests with coverage (`test:coverage`) |
| Build, typecheck, security headers | [`ci.yml`](../../../.github/workflows/ci.yml) | Build, Typecheck, Verify exchange security headers |
| Deploy gate (tests, markets check, headers) | [`deploy-exchange.yml`](../../../.github/workflows/deploy-exchange.yml) | Test exchange and following steps |
| Smoke against a deployed URL | [`live-smoke.yml`](../../../.github/workflows/live-smoke.yml) | Manual dispatch |

## Coverage (measured locally, 2026-12-02, `vitest run --coverage`)

127 test files, 1442 tests, all passing (Node 26 locally; CI uses the version in `.node-version`).

| Scope | Lines | Enforced floor |
|-------|-------|----------------|
| Global | 25.29% | 25 (statements 24, functions 22, branches 22) |
| `src/services/**` | 35.79% | 30 |
| `src/features/swap/**` | 47.11% | 30 |
| `src/lib/**` (without `lib/data-service`) | 53.16% | 30 |

About three quarters of the lines are not exercised by unit tests.

## Open items before mainnet

- **Coverage gaps in money paths:** `services/candlesService.ts`, `services/gateway/**` and
  `services/gateways/**` have little or no unit coverage; `transactionService.ts`,
  `multiAccount.ts` and `assetService.ts` are low. `PoolsPanel` and `LiquidityPanel` are barely covered.
- **`lib/data-service/**`** is excluded from coverage and has not had its separate audit here.
- **CSP:** hardening and the Report-Only rollout are tracked in ECO-129; live enforcement
  and violation reports are not verified by this review.
- **Per-network builds:** tracked in ECO-2125.
- **Third-party runtime dependencies:** the Solana bridge API and AMM indexer are hosted on Railway.

## Not re-verified for this revision

Dependency audit, bundle size, Docker/nginx path, accessibility, E2E results, live
deployment behaviour and backend readiness.
