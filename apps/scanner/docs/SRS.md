# Software Requirements Specification

## DecentralScan — Blockchain Explorer for DecentralChain (DCC)

| | |
|---|---|
| **Document Version** | 2.0.0 |
| **Date** | 2026-12-02 |
| **Status** | Current |
| **Product** | DecentralScan |
| **Repository** | `apps/scanner` within the DecentralChain monorepo |

### Revision History

| Version | Date | Changes |
|---|---|---|
| 1.0.0 | 2026-03-18 | Initial release (client-side SPA design) |
| 2.0.0 | 2026-12-02 | Rewritten for the server-rendered application; status added to every requirement; measured performance baseline |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Overview](#2-system-overview)
3. [Definitions & Acronyms](#3-definitions--acronyms)
4. [Constraints & Assumptions](#4-constraints--assumptions)
5. [Module Requirements](#5-module-requirements)
6. [Cross-Cutting Requirements](#6-cross-cutting-requirements)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [External Interfaces](#8-external-interfaces)
9. [Data Dictionary](#9-data-dictionary)

---

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements of **DecentralScan**, the block explorer for the DecentralChain (DCC) network, and records whether each one is met.

### 1.2 Scope

DecentralScan is a server-side rendered React Router application served by a Node.js process (`react-router-serve`). After hydration, the browser queries the DCC node, matcher and data service directly. It covers blocks, transactions, addresses, assets, DEX pairs, network topology and node health.

### 1.3 Requirement Conventions

**Requirement IDs** follow `{MODULE}-{CATEGORY}-{SEQ}` or `{AREA}-{SEQ}`. Category: `F` functional, `D` data, `UI` interface, `E` error. Priority: **P0** must-have, **P1** expected, **P2** nice-to-have.

**Status** is **Met** or **Unmet**, assessed on 2026-12-02 against `main` by code inspection, plus measurement where a note says so. A partly satisfied requirement is **Unmet**, with the gap in the note. Anything not verifiable is also **Unmet**.

---

## 2. System Overview

### 2.1 Architecture

```
Browser ──HTTP──> Caddy (TLS, edge headers, /api/greencheck proxy)
                    │
                    v
        react-router-serve (Node.js, SSR)
          - route loaders (Block, Transaction, Address, Asset, Generator)
          - resource routes: /api/health, /api/faucet, /api/geo/:ip/json,
            /sitemap.xml, /robots.txt
                    │
   server and, after hydration, browser
                    v
        DCC node REST  ·  Matcher  ·  Data Service
```

* `src/entry.server.tsx` streams the HTML and sets the security headers.
* `src/root.tsx` reads `DCC_NODE_URL`, `DCC_MATCHER_URL` and `DCC_DATA_SERVICE_URL` at runtime and injects them as `window.__DCC_CONFIG__`, so one image serves any network. Nothing is prerendered.
* Client data fetching uses TanStack React Query.
* Leaflet is stubbed in the server bundle and loaded only in the browser.

### 2.2 Technology Stack

React 19, React Router 8 (framework mode, SSR), Vite 8, TypeScript, Tailwind CSS 4, Radix UI / shadcn, TanStack React Query 5, Recharts 3, Leaflet / React-Leaflet, Cytoscape.js with fcose, next-themes, Sentry, Vitest, Playwright, Biome. Exact versions are in `apps/scanner/package.json`.

### 2.3 Page Map

Source of truth: `src/routes.ts`.

| Navigation | Route | Module ID |
|---|---|---|
| Dashboard | `/` (alias `/dashboard`) | MOD-DASH |
| Blocks | `/blocks`, detail `/blockdetail` | MOD-BLOCKS |
| Transactions (lookup and mempool tabs) | `/transaction` | MOD-TX, MOD-MEMPOOL |
| Address | `/address` | MOD-ADDR |
| Assets | `/asset` | MOD-ASSET |
| DEX Pairs | `/dexpairs` | MOD-DEX |
| Network (overview, peers, node tabs) | `/network` | MOD-STATS, MOD-PEERS, MOD-NODE |
| Stress | `/stress` | no requirements defined yet |
| Faucet (non-mainnet) | `/faucet` | no requirements defined yet |
| (deep link) | `/generator?addr=` | no requirements defined yet |

Off-navigation routes that stay active: `/home`, `/blockfeed`, `/unconfirmedtransactions`, `/distributiontool`, `/transactionmap`, `/networkstatistics`, `/networkmap`, `/peers`, `/sustainability`, `/node`. Module requirements in section 5 are assessed against these pages.

---

## 3. Definitions & Acronyms

| Term | Definition |
|---|---|
| **DCC** | DecentralChain — the blockchain network (Dcc-protocol fork, LPoS consensus) |
| **Block Height** | Sequential integer identifying each block in the chain (starts at 1) |
| **Generator** | The address of the node that forged/mined a given block |
| **TX** | Transaction — an atomic state change on the blockchain |
| **Mempool** | The pool of unconfirmed transactions awaiting inclusion in a block |
| **DEX** | Decentralized Exchange — the protocol-native order matching engine |
| **Matcher** | The off-chain service that matches buy/sell orders for the DEX |
| **Asset** | A user-issued digital token on the DCC chain (fungible or NFT) |
| **NFT** | Non-Fungible Token — an asset with quantity = 1 and decimals = 0 |
| **Lease** | A delegation of DCC stake to a node for Liquid Proof-of-Stake |
| **Ride** | DCC's native smart contract language |
| **Green Hosting** | Server infrastructure verified by The Green Web Foundation to run on renewable energy |
| **Gini Coefficient** | A statistical measure of distribution inequality (0 = perfectly equal, 1 = maximally concentrated) |
| **BFS** | Breadth-First Search — the graph traversal algorithm used in Transaction Map |

---

## 4. Constraints & Assumptions

### 4.1 Constraints

| ID | Constraint |
|---|---|
| C-01 | The app has no database of its own. Chain data comes from DCC services; its server renders pages and exposes only the resource routes in 2.1. |
| C-02 | The DCC node REST API is the authoritative data source. Freshness depends on polling. |
| C-03 | Peer geo-enrichment uses ipinfo.io through the server proxy; its rate limit applies (optional `IPINFO_TOKEN`). |
| C-04 | Green hosting verification depends on The Green Web Foundation API. |
| C-05 | The matcher and data service have independent availability. |
| C-06 | The asset distribution endpoint returns at most 1,000 entries per page. |
| C-07 | Design tokens are specified in OKLCH. |

### 4.2 Assumptions

| ID | Assumption |
|---|---|
| A-01 | The user has a current evergreen browser. |
| A-02 | The configured node, matcher and data service allow cross-origin requests from the explorer. |
| A-03 | Block times and polling intervals are on the order of seconds. |
| A-04 | The runtime environment supplies the `DCC_*` URLs; unset values default to mainnet. |
| A-05 | Deep links with query parameters (`height`, `id`, `addr`, `assetId`) are shareable. |

---

## 5. Module Requirements

---

### 5.1 MOD-HOME: Landing Page

**Route:** `/home`
**Purpose:** First-time visitor landing page with hero, search, and feature discovery.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| HOME-F-01 | P0 | The page SHALL display a hero section with the application title ("DecentralScan"), a subtitle describing its purpose, and a global search bar. | **Met** |
| HOME-F-02 | P0 | The page SHALL display a grid of 6 feature cards, each linking to a primary page: Block Explorer (`/blocks`), Live Block Feed (`/blockfeed`), Asset Explorer (`/asset`), Network Statistics (`/networkstatistics`), Network Map (`/networkmap`), Distribution Tool (`/distributiontool`). | **Met** |
| HOME-F-03 | P0 | Each feature card SHALL display an icon, a title, and a one-line description. Clicking any card SHALL navigate to the corresponding route. | **Met** |
| HOME-F-04 | P1 | The page SHALL include an "Open Dashboard" button that navigates to `/dashboard`. | **Met** |
| HOME-F-05 | P0 | The search bar SHALL support the same intelligent routing logic defined in [§6.2](#62-search-system). | **Met** |

#### UI Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| HOME-UI-01 | P1 | Feature cards SHALL be arranged in a 3×2 grid on desktop (≥1024px), 2×3 on tablet (≥768px), and 1×6 stacked on mobile (<768px). | **Met** — `/home`: `grid md:grid-cols-2 lg:grid-cols-3`, one column below 768px. The page is not linked from the navigation. |
| HOME-UI-02 | P1 | Feature card icons SHALL use the `text-info` semantic color with a `bg-info/10` rounded container. Card titles SHALL transition to `text-info` on hover. | **Met** |

---

### 5.2 MOD-DASH: Network Dashboard

**Route:** `/dashboard` (application default)
**Purpose:** At-a-glance network health with real-time auto-refresh.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DASH-F-01 | P0 | The page SHALL display 3 stat cards: **Current Block Height** (formatted with locale separators), **Node Version** (e.g., "DCC v1.3.5"), and **Last Block** (relative time, e.g., "12s ago"). | **Unmet** — Last Block shows an absolute UTC time, not a relative one. |
| DASH-F-02 | P0 | The page SHALL display a "Latest Block" detail card showing: Block ID (truncated, copyable), Height (linked to BlockDetail), Transaction count, Timestamp (absolute), Reward (in DC), and Generator address (linked to Address page). | **Met** |
| DASH-F-03 | P0 | The page SHALL display a "Recent Blocks" section listing the last 50 blocks in a table with columns: Height (linked), Block ID (truncated, copyable), Transactions, Generator (linked), and Time (relative). | **Met** |
| DASH-F-04 | P0 | The page SHALL provide an auto-refresh toggle (labeled switch). When enabled, all data SHALL re-fetch every **15 seconds**. When disabled, data SHALL only load on page mount. | **Unmet** — Height and latest block poll every 5s; only the recent-blocks table uses 15s. Node version is not re-polled. |
| DASH-F-05 | P1 | Each stat card SHALL display a decorative gradient background circle (opacity 10%) using the value of the `gradient` prop, and an icon whose color derives from the same prop via `bg-` → `text-` replacement. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DASH-D-01 | P0 | Block height SHALL be fetched via `GET /blocks/height`. | **Met** |
| DASH-D-02 | P0 | Latest block SHALL be fetched via `GET /blocks/last`. | **Met** |
| DASH-D-03 | P0 | Node version SHALL be fetched via `GET /node/version`. | **Met** |
| DASH-D-04 | P0 | Recent blocks SHALL be fetched via `GET /blocks/headers/seq/{from}/{to}` where `from = max(1, height - 49)` and `to = height`. | **Met** |

#### Error Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DASH-E-01 | P0 | While any data is loading, the corresponding UI region SHALL display a skeleton placeholder matching the expected layout dimensions. | **Unmet** — Stat cards show "..." and the latest-block card is hidden while loading; only the table has skeletons. |
| DASH-E-02 | P1 | If any API call fails, the stat card SHALL display "..." as the value rather than crashing. | **Unmet** — A failed height request renders "0", not "...". |

---

### 5.3 MOD-BLOCKS: Block Browser

**Route:** `/blocks`
**Purpose:** Paginated, chronological block list for navigating blockchain history.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| BLOCKS-F-01 | P0 | The page SHALL display a table of blocks with columns: **Height** (numeric, linked to BlockDetail), **Block ID** (truncated to 16 chars, copyable), **Transactions** (count), **Generator** (truncated address, linked to Address page), **Time** (relative, e.g., "2m ago"). | **Unmet** — Time column shows an absolute UTC timestamp. |
| BLOCKS-F-02 | P0 | The table SHALL display a fixed page size of **50 blocks**. | **Met** |
| BLOCKS-F-03 | P0 | Pagination controls SHALL include 4 buttons: **First** (go to block 1), **Previous** (decrement by page size), **Next** (increment by page size), **Last** (go to most recent). | **Met** |
| BLOCKS-F-04 | P0 | The page SHALL display a breadcrumb label: "Showing blocks {from} – {to}" and a page indicator: "Page {n} of {total}". | **Met** |
| BLOCKS-F-05 | P0 | The **First** and **Previous** buttons SHALL be disabled when `fromHeight ≤ 1`. The **Next** and **Last** buttons SHALL be disabled when `toHeight ≥ currentHeight`. | **Met** |
| BLOCKS-F-06 | P1 | Clicking any table row SHALL navigate to `/blockdetail?height={block.height}`. | **Met** |

#### Block Detail (Sub-page)

| ID | Priority | Requirement | Status |
|---|---|---|---|
| BLOCKS-F-10 | P0 | `/blockdetail` SHALL accept either `?height={N}` or `?id={blockId}` as URL parameters. If `height` is provided, the block SHALL be fetched by height. If `id` is provided, it SHALL be fetched by signature. | **Met** |
| BLOCKS-F-11 | P0 | The detail page SHALL display: Block height, Timestamp (absolute), Block signature (full, copyable), Version (badge), Transaction count, Block size (bytes), Reward (DC), Generator address (linked), and Parent block reference (linked to its own BlockDetail). | **Met** |
| BLOCKS-F-12 | P0 | The page SHALL list all transactions in the block. Each transaction row SHALL link to `/transaction?id={tx.id}`. | **Met** |
| BLOCKS-F-13 | P1 | A collapsible raw JSON section SHALL display the full block API response. | **Unmet** — Raw JSON is shown but is not collapsible. |
| BLOCKS-F-14 | P0 | A back button SHALL call `window.history.back()`. | **Met** |

#### Error Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| BLOCKS-E-01 | P0 | If the block is not found (API returns 404 or null), an alert SHALL display: "Block not found". | **Met** — SSR loader returns 404 with a "Block Not Found" page. |
| BLOCKS-E-02 | P0 | If the API returns an error, a destructive alert SHALL render with the error message text. | **Met** |

---

### 5.4 MOD-BFEED: Live Block Feed

**Route:** `/blockfeed`
**Purpose:** Real-time streaming view of new blocks as they are forged.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| BFEED-F-01 | P0 | The page SHALL poll for new blocks and prepend them to a live-updating list. The list SHALL retain a maximum of **50 blocks** (oldest are evicted). | **Met** |
| BFEED-F-02 | P0 | A live status indicator SHALL display when the feed is active: a Card with a green-tinted background (`border-success/20 bg-success/5`), a pulsing Activity icon (`text-success`), and the text "live — Monitoring for new blocks". | **Met** |
| BFEED-F-03 | P0 | A **Pause/Resume** button SHALL toggle the feed between active and paused states. When paused, polling stops and the live indicator disappears. | **Met** |
| BFEED-F-04 | P0 | Each block card SHALL display: Block height (in a prominent `bg-primary text-primary-foreground` box), Timestamp (absolute + relative), Transaction count (badge), Block ID (truncated, copyable), and Generator address (linked, `text-link hover:text-link-hover`). | **Met** |
| BFEED-F-05 | P1 | Each block card SHALL include a collapsible "Show Transactions" section. When expanded, the component SHALL fetch the full block at that height and list all transactions with their IDs (linked to Transaction page). | **Met** |
| BFEED-F-06 | P0 | A "View Details" link button on each card SHALL navigate to `/blockdetail?height={height}`. | **Met** |
| BFEED-F-07 | P1 | When a gap of more than 1 block is detected between the last known height and the new height, the system SHALL fetch intermediate block headers via `fetchBlockHeadersSeq` to fill the gap. If the gap exceeds a safety threshold (50 blocks), a console warning SHALL be logged and only the new block SHALL be appended. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| BFEED-D-01 | P0 | Current height SHALL be polled via `useBlockHeight()` hook (enabled only when not paused). | **Met** |
| BFEED-D-02 | P0 | Latest block SHALL be polled via `useLatestBlock()` hook (enabled only when not paused). | **Met** |
| BFEED-D-03 | P1 | Transaction data for expanded blocks SHALL be fetched on-demand via `fetchBlockAt(height)`. | **Met** |

---

### 5.5 MOD-TX: Transaction Explorer

**Route:** `/transaction`
**Purpose:** Search, view, and inspect individual transactions (confirmed or unconfirmed).

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| TX-F-01 | P0 | The page SHALL display a search form that accepts a transaction ID. On submission, the URL SHALL update to `/transaction?id={txId}`. | **Met** |
| TX-F-02 | P0 | The system SHALL first attempt to fetch the transaction as **confirmed** (`GET /transactions/info/{id}`). If that returns 404/error, it SHALL fall back to **unconfirmed** (`GET /transactions/unconfirmed/info/{id}`). | **Met** — The SSR loader runs both lookups in parallel and prefers the confirmed result. |
| TX-F-03 | P0 | The transaction detail card SHALL display: TX ID (full, copyable), Type (named badge), Version, Timestamp (absolute), Fee (in DC), Block height (linked to BlockDetail, or "Unconfirmed" badge), and Status (Confirmed with CheckCircle icon / Unconfirmed with Clock icon). | **Met** |
| TX-F-04 | P0 | A "Parties" section SHALL display: Sender address (linked), Recipient address (linked, if applicable), Amount (with asset name), and Asset ID (linked to Asset page). | **Met** |
| TX-F-05 | P1 | A collapsible raw JSON section SHALL display the full transaction API response. | **Unmet** — Raw JSON is shown but is not collapsible. |
| TX-F-06 | P0 | A back button SHALL call `window.history.back()`. | **Met** |

#### Error Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| TX-E-01 | P0 | If neither confirmed nor unconfirmed lookup succeeds, an alert SHALL display: "Transaction not found". | **Met** — SSR loader returns 404. |
| TX-E-02 | P0 | If the API returns an error, a destructive alert SHALL render with `error.message`. | **Met** |

---

### 5.6 MOD-TXMAP: Transaction Flow Map

**Route:** `/transactionmap`
**Purpose:** Interactive graph visualization of value transfers between addresses using BFS traversal.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| TXMAP-F-01 | P0 | A configuration card SHALL provide the following inputs: **Asset ID** (text, optional — if blank, analyzes all assets), **Root Address** (text, required), **Max Hops** (slider, range 1–4, default 2), **Transactions Per Address** (slider, range 50–500, default 200), and a **Treat as Native** checkbox (for DCC). | **Unmet** — Hops and per-address limit are number inputs, not sliders; "Treat as Native" is a switch. |
| TXMAP-F-02 | P0 | A "Build Map" button SHALL launch an asynchronous BFS graph traversal starting from the root address. A "Clear" button SHALL reset the graph and all form state. | **Met** |
| TXMAP-F-03 | P0 | The BFS traversal SHALL: for each address in the queue, fetch up to `perAddressLimit` transactions; extract Transfer (type 4) and MassTransfer (type 11) transactions; identify counterparty addresses; add them to the next hop's queue if not yet visited. | **Met** |
| TXMAP-F-04 | P0 | The graph SHALL be rendered using Cytoscape.js with an **fcose** (fast compound spring-embedder) layout. Nodes (addresses) SHALL be blue circles sized proportionally to total transfer amount. Edges (transfers) SHALL be purple bezier curves with width proportional to transfer amount. | **Met** |
| TXMAP-F-05 | P1 | Clicking a node SHALL copy the address to clipboard and show a toast notification. Clicking an edge SHALL copy the transaction ID and show a toast with amount and timestamp. | **Unmet** — Clicks copy to the clipboard but notify with `alert()`, not a toast. |
| TXMAP-F-06 | P1 | During traversal, a progress indicator SHALL show the current hop number and count of addresses/transfers discovered. | **Unmet** — Progress shows hop and processed addresses, not transfers discovered. |
| TXMAP-F-07 | P0 | Three stats cards below the graph SHALL show: **Addresses** (node count), **Transfers** (edge count), and **Hops Explored**. | **Met** |

#### Validation Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| TXMAP-F-10 | P0 | If the root address field is empty, the system SHALL alert "Root address required". | **Met** — Shown as an inline alert. |
| TXMAP-F-11 | P0 | If the root address does not match DCC address format (starts with '3', length ≥ 30 characters), the system SHALL alert "Invalid address format". | **Met** — Shown as an inline alert. |
| TXMAP-F-12 | P1 | Alias addresses (matching `alias:*` pattern) SHALL be skipped during traversal. | **Met** |

---

### 5.7 MOD-MEMPOOL: Unconfirmed Transactions

**Route:** `/unconfirmedtransactions`
**Purpose:** Real-time mempool view with filtering and auto-refresh.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| MEMPOOL-F-01 | P0 | The page SHALL display all unconfirmed transactions in a table with columns: **TX ID** (truncated, copyable), **Type** (named badge), **From** (address, linked), **To** (address, linked), **Amount** (DC), **Fee** (DC), **Time** (relative). | **Met** — `/unconfirmedtransactions`. |
| MEMPOOL-F-02 | P0 | An auto-refresh toggle SHALL control a **5-second** polling interval. When enabled, the table SHALL update in-place without scroll position reset. | **Met** — `/unconfirmedtransactions`. |
| MEMPOOL-F-03 | P0 | A search input SHALL filter the table by transaction ID or sender/recipient address. Filtering SHALL be performed client-side on the cached dataset. | **Met** — `/unconfirmedtransactions`. |
| MEMPOOL-F-04 | P0 | Clicking a TX ID link SHALL navigate to `/transaction?id={id}`. Clicking an address SHALL navigate to `/address?addr={addr}`. | **Met** — `/unconfirmedtransactions`. |

#### Error Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| MEMPOOL-E-01 | P0 | If the API returns an error, a destructive alert SHALL render. | **Met** — `/unconfirmedtransactions`. |
| MEMPOOL-E-02 | P0 | If the pool is empty, the message "No unconfirmed transactions" SHALL display. If the search has no matches, "No transactions match your search" SHALL display. | **Met** — `/unconfirmedtransactions`. |

---

### 5.8 MOD-ADDR: Address Profile

**Route:** `/address`
**Purpose:** Comprehensive wallet view with balances, transaction history, NFTs, and leases.

This module uses an internal **4-tab** layout. Each tab is specified as a sub-section.

#### General Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-F-01 | P0 | The page SHALL display a search bar that accepts a DCC address. On submission, the URL SHALL update to `/address?addr={address}`. | **Met** |
| ADDR-F-02 | P0 | Below the search bar, the resolved address SHALL be displayed in full with a CopyButton. | **Met** |
| ADDR-F-03 | P0 | A tab bar SHALL present 4 tabs: **Balances**, **Transactions**, **NFTs**, **Leases**. The active tab SHALL be visually distinguished. | **Met** |

#### Tab 1: Balances

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-F-10 | P0 | The Balances tab SHALL list all assets held by the address. Each row SHALL display: Asset logo (with fallback), Asset name, Balance (human-readable with decimals applied), and Raw balance (smallest unit). | **Met** |
| ADDR-F-11 | P0 | Clicking an asset row SHALL navigate to `/asset?id={assetId}`. | **Met** |
| ADDR-F-12 | P1 | The asset logo SHALL be resolved in order: (1) hardcoded DCC/CR logos, (2) approved logo from `AssetLogoRequest.filter()`, (3) fallback Coins icon in a gradient circle. If the image fails to load, the fallback SHALL be shown. | **Met** |

#### Tab 2: Transactions

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-F-20 | P0 | The Transactions tab SHALL display the last 50 transactions for the address in a sortable table with columns: **Type** (named badge), **TX ID** (truncated, copyable), **Sender** (linked), **Recipient** (linked), **Amount**, **Fee**, **Timestamp**. | **Unmet** — Only TX ID, Type, Timestamp and Fee columns; no Sender, Recipient or Amount. |
| ADDR-F-21 | P0 | Column headers for **Type**, **Timestamp**, and **Fee** SHALL be clickable to toggle sort direction (ascending ↔ descending). An ArrowUpDown icon SHALL indicate the sort state. | **Met** |
| ADDR-F-22 | P1 | A search input SHALL filter transactions by sender or recipient address (client-side). | **Met** |
| ADDR-F-23 | P1 | A type filter dropdown SHALL allow filtering by transaction type (e.g., Transfer, MassTransfer, InvokeScript). "All Types" SHALL be the default. | **Unmet** — The type filter lists raw numeric type codes. |
| ADDR-F-24 | P0 | Clicking a TX ID SHALL navigate to `/transaction?id={id}`. | **Met** |

#### Tab 3: NFTs

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-F-30 | P0 | The NFTs tab SHALL display all NFTs held by the address in a responsive grid (4 columns on large screens, 2 on medium, 1 on small). | **Unmet** — Small screens show 2 columns, not 1. |
| ADDR-F-31 | P0 | Each NFT card SHALL display the asset logo and name. Clicking SHALL navigate to `/asset?id={nftId}`. | **Met** |
| ADDR-F-32 | P0 | The system SHALL fetch up to **100 NFTs** via `fetchAddressNFTs(address, 100)`. | **Met** |

#### Tab 4: Leases

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-F-40 | P0 | The Leases tab SHALL display all active leases in a table with columns: **Lease ID** (truncated, copyable), **Recipient** (linked to Address page), **Amount** (in DC), **Status** (badge, always "Active" with success color). | **Unmet** — No copy button on Lease ID; the status badge does not use the success color. |
| ADDR-F-41 | P0 | Clicking a recipient address SHALL navigate to `/address?addr={recipient}`. | **Unmet** — The URL changes, but the page keeps its local `address` state, so the content can stay on the previous address. |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ADDR-D-01 | P0 | Balances SHALL be fetched via `GET /assets/balance/{address}`. | **Met** |
| ADDR-D-02 | P0 | Transactions SHALL be fetched via `GET /transactions/address/{address}/limit/50`. | **Met** |
| ADDR-D-03 | P0 | NFTs SHALL be fetched via the NFT-specific asset endpoint with limit 100. | **Met** |
| ADDR-D-04 | P0 | Leases SHALL be fetched via `GET /leasing/active/{address}`. | **Met** |

---

### 5.9 MOD-ASSET: Asset Explorer

**Route:** `/asset`
**Purpose:** Token metadata, supply info, and real-time transfer activity analysis.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ASSET-F-01 | P0 | The page SHALL display a search bar that accepts an asset ID. On submission, the URL SHALL update to `/asset?id={assetId}`. | **Met** |
| ASSET-F-02 | P0 | The asset detail card SHALL display: Asset name (with logo), Decimal places, Asset ID (full, copyable), Total quantity (formatted), Reissuable status (Yes/No badge), Issuer address (linked to Address page), and Description. | **Met** |
| ASSET-F-03 | P1 | A "View Distribution" card SHALL link to `/distributiontool?assetId={assetId}`. | **Met** |
| ASSET-F-04 | P1 | A collapsible raw JSON section SHALL display the full asset API response. | **Unmet** — Raw JSON is shown but is not collapsible. |

#### Asset Activity Widget

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ASSET-F-10 | P1 | An "Asset Activity (Last 24h Est.)" section SHALL analyze transfer activity across the most recent 8 blocks. | **Met** |
| ASSET-F-11 | P1 | The widget SHALL aggregate Transfer (type 4) and MassTransfer (type 11) transactions to compute: per-asset transaction count, per-asset total volume, and unique asset count. | **Met** |
| ASSET-F-12 | P1 | A **pie chart** SHALL display the transaction distribution across the top assets. | **Met** |
| ASSET-F-13 | P1 | A **horizontal bar chart** SHALL display the transaction volume by asset. | **Unmet** — The bar chart plots transaction count, not volume. |
| ASSET-F-14 | P1 | A "Top Assets" grid SHALL list the top 8 assets by transaction count. Each item SHALL show: Asset logo, Asset name, Total amount transferred, and TX count (badge). Each item SHALL link to `/asset?id={assetId}`. | **Met** |

---

### 5.10 MOD-DEX: DEX Pair Monitor

**Route:** `/dexpairs`
**Purpose:** Decentralized exchange trading pair listings with price and volume data.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DEX-F-01 | P0 | The page SHALL display 3 stat cards: **Total Pairs** (count), **Total Volume 24h** (sum), **Total Trades 24h** (sum). | **Met** |
| DEX-F-02 | P0 | The page SHALL display a sortable table of all DEX pairs with columns: **Pair** (amount/price asset names with logos), **Last Price** (8 decimal places), **24h Change %** (green with TrendingUp icon if positive, red with TrendingDown icon if negative), **24h High**, **24h Low**, **Volume 24h**, **Trades**. | **Unmet** — One logo per pair, and positive change uses the default badge color rather than green. |
| DEX-F-03 | P0 | All column headers SHALL be sortable. Clicking a header SHALL toggle between ascending and descending order. | **Unmet** — The Pair column is not sortable. |
| DEX-F-04 | P0 | A search input SHALL filter pairs by pair name (client-side). | **Met** |
| DEX-F-05 | P1 | A refresh button SHALL manually re-fetch the orderbook data. The button SHALL display a spinning animation while the fetch is in progress. | **Met** |
| DEX-F-06 | P0 | Clicking an asset name in a pair SHALL navigate to `/asset?id={assetId}`. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DEX-D-01 | P0 | Pair list SHALL be fetched from the DEX Matcher API (`GET /matcher/orderbook`). Results SHALL be cached with a staleTime of **60 seconds**. | **Met** |
| DEX-D-02 | P0 | For each pair, detailed stats SHALL be fetched from the Data Service API (`GET /v0/pairs/{amountAsset}/{priceAsset}`) with a **100ms delay** between requests to avoid rate limiting. | **Met** |
| DEX-D-03 | P0 | Asset names SHALL be resolved via a single batch `POST /assets/details` request. | **Met** |

---

### 5.11 MOD-DIST: Distribution Analyzer

**Route:** `/distributiontool`
**Purpose:** Token holder analysis with wealth concentration metrics, downloadable datasets, and tier classification.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DIST-F-01 | P0 | The page SHALL display an input form with: **Asset ID** (text, pre-populated from `?assetId` URL param if present), **Height** (number, defaults to `currentHeight - 10`), and a **Fetch Distribution** button. | **Met** |
| DIST-F-02 | P0 | Height SHALL be validated within the range `[currentHeight - 2000, currentHeight - 10]`. Out-of-range values SHALL show an inline alert: "Height too recent" or "Height too old". | **Unmet** — The range is enforced with `alert()`, not an inline alert. |
| DIST-F-03 | P0 | During fetch, a progress card SHALL display: pages fetched, holders discovered, and a loading progress indicator. | **Met** |
| DIST-F-04 | P0 | After fetch, 4 stats cards SHALL display: **Asset** (name with logo), **Supply** (total, formatted), **Total Holders** (count), **Gini Coefficient** (0.000–1.000 scale). | **Met** |
| DIST-F-05 | P0 | A holder tier card SHALL classify each address into one of four tiers based on percentage of total supply held: **Whale** (🐋 ≥ 1%), **Shark** (🦈 ≥ 0.1%), **Dolphin** (🐬 ≥ 0.01%), **Shrimp** (🦐 < 0.01%). Each tier SHALL display its emoji, label, count of addresses, and combined balance. | **Unmet** — Defect: thresholds (0.01 / 0.001 / 0.0001) are compared with a value already in percent, so tiers are 100x too low; combined balance is not shown. |
| DIST-F-06 | P0 | A searchable, sortable, paginated table SHALL list all holders with columns: **Rank**, **Address** (truncated, copyable), **Balance** (human-readable), **Supply %**, **Cumulative %**. Page size: **25 rows**. | **Met** |
| DIST-F-07 | P0 | The table SHALL support sorting by any column (click header to toggle). | **Unmet** — The Address column is not sortable. |
| DIST-F-08 | P0 | A search input SHALL filter holders by address (client-side match). | **Met** |
| DIST-F-09 | P1 | Two download buttons SHALL export the complete holder dataset: **Download CSV** (comma-separated, with headers) and **Download JSON** (prettified array of objects). | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DIST-D-01 | P0 | Distribution data SHALL be fetched via `GET /assets/{assetId}/distribution/{height}` using cursor-based pagination (1,000 holders per page, `after` parameter for cursor). | **Met** |
| DIST-D-02 | P0 | Asset metadata (supply, decimals, name) SHALL be fetched via `GET /assets/details/{assetId}`. | **Met** |
| DIST-D-03 | P0 | An `onProgress` callback SHALL relay page count and holder count to the UI during paginated fetch. | **Met** |

---

### 5.12 MOD-STATS: Network Statistics

**Route:** `/networkstatistics`
**Purpose:** Historical blockchain analytics with charts and performance metrics.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| STATS-F-01 | P0 | The page SHALL display 4 stat cards: **Avg Block Time** (seconds, to 1 decimal), **TPS** (transactions per second, to 2 decimals), **Avg TX per Block**, **Connected Peers** (count). | **Unmet** — Block time shows 2 decimals and TPS 3. |
| STATS-F-02 | P0 | A Node Information card SHALL display: Node version, Blockchain height, and Block generator status (Active/Inactive). | **Met** |
| STATS-F-03 | P0 | The page SHALL render 4 Recharts charts: | **Unmet** — Volume trend buckets by block count and labels them "Nh ago", not by real hours. |

| Chart | Type | X-Axis | Y-Axis | Data Source |
|---|---|---|---|---|
| Transaction Volume Trend | Bar | Hour bucket | TX count | Last 100 blocks, bucketed by hour |
| Transactions per Block | Bar | Block height | TX count | Last 50 blocks |
| Block Time | Line | Block height | Seconds | Delta between consecutive block timestamps |
| Block Size | Line | Block height | Bytes | `blocksize` field from block headers |

| ID | Priority | Requirement | Status |
|---|---|---|---|
| STATS-F-04 | P1 | A summary grid SHALL display: Total transactions analyzed, Blocks analyzed, Average block size, and Maximum block size. | **Met** |
| STATS-F-05 | P1 | All charts SHALL display a Tooltip on hover showing the exact data point values. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| STATS-D-01 | P0 | Analytics SHALL be computed from the last **100 block headers** fetched via `GET /blocks/headers/seq/{from}/{to}`. | **Met** |
| STATS-D-02 | P0 | Peer count SHALL be fetched via `GET /peers/connected`. | **Met** |
| STATS-D-03 | P0 | Node status and version SHALL be fetched via `GET /node/status` and `GET /node/version`. | **Met** |

---

### 5.13 MOD-NMAP: Network Map

**Route:** `/networkmap`
**Purpose:** Geographic visualization of peer nodes on an interactive world map.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| NMAP-F-01 | P0 | The page SHALL render a Leaflet map centered on a global view with OpenStreetMap tiles. | **Met** |
| NMAP-F-02 | P0 | Each known peer SHALL be plotted as a blue circle marker at its geolocated coordinates. | **Unmet** — Defect: `fetchGeoForIp` drops the `loc` field, so no peer gets coordinates and no marker is plotted. |
| NMAP-F-03 | P0 | Clicking a marker SHALL open a popup displaying: Peer name (or "Unknown"), Address, and Location. | **Unmet** — No markers to click (see NMAP-F-02). |
| NMAP-F-04 | P0 | Below the map, 3 stats cards SHALL display: **Connected Peers** (count), **All Known Peers** (count), and **Regions** (count of unique geographic regions). | **Unmet** — The third card counts geolocated peers, not regions. |
| NMAP-F-05 | P1 | Below the stats, a scrollable peer list SHALL display all connected peers with their addresses. | **Unmet** — The list is built from geolocated peers, so it is empty (see NMAP-F-02). |
| NMAP-F-06 | P2 | Geolocation SHALL use real data from the `/api/geo` proxy. | **Unmet** — Mock data is gone and the proxy is used, but coordinates are lost (see NMAP-F-02). |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| NMAP-D-01 | P0 | Connected peers SHALL be fetched via `GET /peers/connected`. | **Met** |
| NMAP-D-02 | P0 | All known peers SHALL be fetched via `GET /peers/all`. | **Met** |

---

### 5.14 MOD-PEERS: Peer Status

**Route:** `/peers`
**Purpose:** Comprehensive peer network monitoring with status categorization, geo-enrichment, and green hosting verification.

This module uses an internal **4-tab** layout.

#### General Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| PEERS-F-01 | P0 | The page SHALL display 4 stat cards: **Connected** (with success icon), **All Peers** (with info icon), **Suspended** (with warning icon), **Blacklisted** (with destructive icon). Each card SHALL use the appropriate semantic color token for its icon and background. | **Met** |
| PEERS-F-02 | P0 | A tab bar SHALL present 4 tabs: **Connected**, **All Peers**, **Suspended**, **Blacklisted**. | **Met** |

#### Per-Tab Table (applies to all 4 tabs)

| ID | Priority | Requirement | Status |
|---|---|---|---|
| PEERS-F-10 | P0 | Each tab SHALL display a table with columns: **Address** (IP:port), **Declared Address**, **Node Name** (resolved from registered node list, or "Unknown Node"), **Country** (city + country name + flag emoji, from geo enrichment), **Green Host** (badge: "Green" with Leaf icon or "Standard"), **Last Seen** (relative time). | **Met** |
| PEERS-F-11 | P0 | The **Node Name** SHALL be resolved by matching the peer's declared address against the `NodeRegistration.list()` approved registrations. | **Unmet** — Matches on `nodeName` against browser-local registrations, not on the declared address. |
| PEERS-F-12 | P0 | **Country** data SHALL be fetched via the `usePeerGeo` hook, which calls `fetchGeoForIp(ip)` (proxied through `/api/geo/{ip}/json` to ipinfo.io) for each unique IP. Country codes SHALL be resolved to full names via `Intl.DisplayNames`. | **Met** |
| PEERS-F-13 | P0 | **Green Host** status SHALL be fetched via `fetchGreenCheck(ip)` (proxied through `/api/greencheck/{ip}` to The Green Web Foundation API). | **Met** — `/api/greencheck` exists only through Caddy (deployed) and the Vite dev proxy; bare `react-router-serve` returns 404. |
| PEERS-F-14 | P1 | While geo and green data is loading for a peer, a Skeleton placeholder SHALL appear in those columns. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| PEERS-D-01 | P0 | Connected: `GET /peers/connected` | **Met** |
| PEERS-D-02 | P0 | All: `GET /peers/all` | **Met** |
| PEERS-D-03 | P0 | Suspended: `GET /peers/suspended` | **Met** |
| PEERS-D-04 | P0 | Blacklisted: `GET /peers/blacklisted` | **Met** |
| PEERS-D-05 | P0 | Geo: `GET /api/geo/{ip}/json` (proxied to ipinfo.io) | **Met** |
| PEERS-D-06 | P0 | Green check: `GET /api/greencheck/{ip}` (proxied to The Green Web Foundation) | **Met** — `/api/greencheck` exists only through Caddy (deployed) and the Vite dev proxy; bare `react-router-serve` returns 404. |

---

### 5.15 MOD-GREEN: Sustainability Dashboard

**Route:** `/sustainability`
**Purpose:** Network sustainability analysis — renewable energy adoption, green hosting providers, and geographic distribution of green nodes.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| GREEN-F-01 | P0 | The page SHALL display 3 stat cards: **Green Hosting %** (percentage of connected peers on green infrastructure, `text-success`), **Green Nodes** (absolute count, `text-success`), **Total Analyzed** (count of peers checked). | **Met** |
| GREEN-F-02 | P0 | A **pie chart** (Recharts) SHALL display the distribution of Green Hosting vs Standard Hosting as proportional slices. | **Met** |
| GREEN-F-03 | P0 | A **Top Green Hosting Providers** list SHALL rank the top 5 providers by node count. Each entry SHALL display: Rank badge (`bg-success/10 text-success`), Provider name, and Count. | **Met** |
| GREEN-F-04 | P0 | A **Top Countries by Green Hosting Adoption** section SHALL list up to 5 countries with: Rank badge, Country name, Node ratio (green/total), Percentage, and a Progress bar visualizing the percentage. | **Met** |
| GREEN-F-05 | P1 | An informational card at the bottom SHALL explain green hosting and credit The Green Web Foundation. | **Met** |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| GREEN-D-01 | P0 | The page SHALL fetch connected peers via `GET /peers/connected`, then for each peer: call `fetchGreenCheck(ip)` and `fetchGeoForIp(ip)` with a **100ms delay** between requests to respect rate limits. | **Met** |
| GREEN-D-02 | P0 | Aggregation SHALL compute: total green/non-green counts, green percentage, provider grouping, and per-country statistics. | **Met** |

---

### 5.16 MOD-NODE: Node Inspector

**Route:** `/node`
**Purpose:** Direct inspection of the connected DCC node's status and configuration.

#### Functional Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| NODE-F-01 | P0 | The page SHALL display 4 info cards (each with an icon in a `bg-info/10` rounded container): **Node Version** (e.g., "DCC v1.3.5"), **State Height** (block number), **Block Generator** (Active/Inactive badge), **History Replier** (Enabled/Disabled badge). | **Met** |
| NODE-F-02 | P0 | A detailed status card SHALL display: Blockchain height, State height, Updated timestamp, and Updated date. | **Met** |
| NODE-F-03 | P1 | A collapsible raw JSON section SHALL display the combined status + version API response. | **Unmet** — Raw JSON is shown but is not collapsible. |

#### Data Requirements

| ID | Priority | Requirement | Status |
|---|---|---|---|
| NODE-D-01 | P0 | Node status SHALL be fetched via `GET /node/status`. | **Met** |
| NODE-D-02 | P0 | Node version SHALL be fetched via `GET /node/version`. | **Met** |

---

## 6. Cross-Cutting Requirements

### 6.1 Navigation & Layout Shell

| ID | Priority | Requirement | Status |
|---|---|---|---|
| NAV-F-01 | P0 | All pages (except Home) SHALL be rendered inside a shared Layout shell that provides: a sticky header with logo + search bar + theme toggle + language switcher, a horizontal scrollable navigation bar with icons and labels for all 15 tabs, and a footer with branding. | **Unmet** — The bar has 8 destinations (plus Faucet off mainnet) instead of the former 15 tabs; header and footer are present. |
| NAV-F-02 | P0 | The active navigation tab SHALL be visually highlighted based on the current route (`useLocation().pathname`). | **Unmet** — The match is an exact pathname comparison, so Dashboard is not highlighted on `/`. |
| NAV-F-03 | P0 | The header SHALL become more opaque (`bg-background/95 backdrop-blur-lg shadow-sm`) when the user scrolls past 20px. | **Met** |
| NAV-F-04 | P1 | A mobile hamburger menu (Menu icon) SHALL toggle a fullscreen overlay navigation on screens < 768px. Clicking any item or the X button SHALL close the menu. | **Unmet** — The menu appears below 1024px as an inline two-column panel, not a full-screen overlay below 768px. Item click and X do close it. |
| NAV-F-05 | P0 | A "Skip to main content" link SHALL be the first focusable element in the DOM (`sr-only` with `focus:not-sr-only`). | **Met** |

### 6.2 Search System

| ID | Priority | Requirement | Status |
|---|---|---|---|
| SEARCH-F-01 | P0 | A `SearchBar` component SHALL be available in the layout header (all pages) and on the Home page hero. | **Met** |
| SEARCH-F-02 | P0 | The search SHALL implement the following routing logic based on input analysis: | **Met** — Inputs of 80+ characters are rejected early as block signatures. |

| Input Pattern | Detection Rule | Navigation Target |
|---|---|---|
| All digits | `/^\d+$/` | `/blockdetail?height={input}` |
| 40+ character string | Length ≥ 40 | Try in order: `fetchBlockById(input)` → `/blockdetail?id={input}`, then `fetchTransactionInfo(input)` → `/transaction?id={input}`, then `fetchAssetDetailsById(input)` → `/asset?id={input}`. First successful match wins. |
| Anything else | Default | `/address?addr={input}` |

| ID | Priority | Requirement | Status |
|---|---|---|---|
| SEARCH-F-03 | P0 | While the search is resolving, the submit button SHALL show a loading spinner. | **Met** |
| SEARCH-F-04 | P0 | If no entity is found for a long-string input, a toast error SHALL display. | **Met** |

### 6.3 Theming

| ID | Priority | Requirement | Status |
|---|---|---|---|
| THEME-F-01 | P0 | The application SHALL support 3 theme modes: **Light**, **Dark**, and **System** (follows OS preference). The default theme SHALL be **Light**. | **Unmet** — Light is the default, but the toggle offers no way to choose System. |
| THEME-F-02 | P0 | Theme selection SHALL be controlled via `next-themes` with `attribute="class"` and `enableSystem=true`. The selected theme SHALL persist across sessions via localStorage. | **Met** |
| THEME-F-03 | P0 | A theme toggle button in the header SHALL cycle between Light (Sun icon) and Dark (Moon icon). | **Met** |
| THEME-F-04 | P0 | All color values SHALL be defined as CSS custom properties in OKLCH color space, registered in `@theme inline` and scoped to `:root` (light) and `.dark` (dark) in `index.css`. The `@custom-variant dark` SHALL use `(&:is(.dark *))`. | **Met** |
| THEME-F-05 | P0 | All page and component styles SHALL use semantic color tokens (`bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `text-link`, `text-success`, `text-warning`, `text-info`, `text-destructive`, etc.) — never raw Tailwind color values (e.g., `text-blue-600`). The only exceptions are saturated branded gradients on card headers (e.g., `from-blue-600 to-blue-700 text-white`). | **Unmet** — Raw palette classes (for example `text-purple-600`) remain in components. |
| THEME-F-06 | P0 | Dark mode SHALL use alpha-based borders (`oklch(1 0 0 / 10%)`) and elevated card surfaces (`card` slightly lighter than `background`) for visual depth hierarchy. | **Met** |

### 6.4 Internationalization

| ID | Priority | Requirement | Status |
|---|---|---|---|
| I18N-F-01 | P0 | The application SHALL support **English** and **Spanish** translations via a `LanguageContext` React context. | **Met** |
| I18N-F-02 | P0 | A language switcher dropdown in the header SHALL allow switching between available languages. | **Met** |
| I18N-F-03 | P0 | The selected language SHALL persist across sessions via **localStorage**. | **Met** |
| I18N-F-04 | P0 | All user-facing static text SHALL be sourced from the translations dictionary via `t('key')`. Dynamic values (numbers, addresses, timestamps) are not translated. | **Unmet** — Hard-coded English remains in Block Detail, Search Bar, Home, Sustainability, Faucet, Generator, Stress, the error pages and parts of the navigation. |
| I18N-F-05 | P1 | Adding a new language SHALL only require adding a new key to the translations record in `translations.tsx` — no structural changes to components. | **Unmet** — The language menu and the stored-preference check name `en` and `es` explicitly. |

### 6.5 Error Handling & Resilience

| ID | Priority | Requirement | Status |
|---|---|---|---|
| ERR-F-01 | P0 | A global `ErrorBoundary` (React class component) SHALL wrap the entire application. It SHALL catch rendering errors via `componentDidCatch()`. | **Met** |
| ERR-F-02 | P0 | The error fallback UI SHALL display: an AlertTriangle icon (`text-destructive` in `bg-destructive/10` circle), the heading "Something went wrong", a description, a "Try Again" button (resets component state), and a "Go to Dashboard" link (navigates to `/`). | **Met** |
| ERR-F-03 | P1 | In development environments, the error stack trace SHALL be displayed in a `<pre>` block below the buttons. | **Met** |
| ERR-F-04 | P0 | If `window.__ERROR_LOGGER__` is defined, caught errors SHALL be forwarded to it (Sentry integration point). | **Unmet** — The boundary calls `logError` (which reports to Sentry when configured) instead of reading `window.__ERROR_LOGGER__`. |
| ERR-F-05 | P0 | Per-page data fetching errors SHALL be handled at the component level via React Query's `error` state, rendered as destructive Alert components with the `error.message` text. The rest of the application SHALL remain functional. | **Unmet** — Several pages (for example Dashboard, Blocks, DEX Pairs) render no error state. |
| ERR-F-06 | P0 | All data-loading regions SHALL display Skeleton placeholders matching the expected content dimensions while queries are in-flight. | **Unmet** — Some regions use "..." or a spinner or image instead of skeletons. |

### 6.6 Data Fetching & Caching

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DATA-F-01 | P0 | All API calls SHALL be managed through TanStack React Query with a shared `QueryClient`. | **Unmet** — DEX pair stats, asset activity and sustainability analysis fetch inside `useEffect`. |
| DATA-F-02 | P0 | Query keys SHALL encode parameter dependencies (e.g., `['block', height, id]`, `['balances', address]`) to prevent stale cache reads and enable automatic refetch on parameter change. | **Met** |
| DATA-F-03 | P0 | Pages with auto-refresh (Dashboard, UnconfirmedTransactions, BlockFeed) SHALL use `refetchInterval` to schedule periodic polling. The interval SHALL be disabled when the feature toggle is off. | **Met** |
| DATA-F-04 | P0 | Computed/derived data (filtered tables, sorted arrays, chart data) SHALL be wrapped in `useMemo` to prevent unnecessary re-renders. | **Unmet** — Some derived data is recomputed on every render. |
| DATA-F-05 | P0 | URL query parameters (`height`, `id`, `addr`, `assetId`) SHALL be the source of truth for detail pages, enabling deep linking and bookmarking. | **Unmet** — Address and Asset copy the URL parameter into local state and do not follow later URL changes. |

### 6.7 Accessibility

| ID | Priority | Requirement | Status |
|---|---|---|---|
| A11Y-F-01 | P0 | All interactive elements (buttons, links, inputs) SHALL be keyboard-navigable and have visible focus indicators. | **Unmet** — Not audited end to end; some table rows are clickable by mouse only. |
| A11Y-F-02 | P0 | All form inputs SHALL have associated labels or `aria-label` attributes. | **Unmet** — Several filter and search inputs rely on a placeholder only. |
| A11Y-F-03 | P0 | Status information SHALL NOT rely solely on color. All color-coded elements (badges, icons) SHALL also have text labels or icon shapes that convey meaning. | **Met** — By code inspection. |
| A11Y-F-04 | P0 | The layout SHALL include a "Skip to main content" link as the first DOM element. | **Met** |
| A11Y-F-05 | P1 | Decorative icons SHALL have `aria-hidden="true"`. Meaningful icons SHALL have descriptive `aria-label` text. | **Unmet** — Many decorative icons lack `aria-hidden`. |
| A11Y-F-06 | P1 | Loading states SHALL use skeleton placeholders rather than spinner-only indicators, to maintain layout stability and prevent content shift. | **Unmet** — DEX Pairs and others use spinners or images for loading. |

---

## 7. Non-Functional Requirements

### 7.1 Performance

| ID | Priority | Requirement | Status |
|---|---|---|---|
| PERF-01 | P0 | Time to Interactive (TTI) SHALL be ≤ **3 seconds** on a 4G connection with cold cache. | **Met** — Lighthouse mobile TTI medians 2.5s to 2.7s on a local build of 2026-12-04; testnet not yet re-measured (see 7.7). |
| PERF-02 | P0 | Page code SHALL be split at the route level so a visit loads only the routes it needs. | **Met** — React Router splits each route module (`splitRouteModules`); `React.lazy` is used only for the map. |
| PERF-03 | P0 | Vendor libraries (React, Recharts, Leaflet, Cytoscape, TanStack Query) SHALL be split into separate chunks to maximize CDN cache efficiency. | **Unmet** — No explicit vendor chunking is configured; chunks follow the bundler defaults. |
| PERF-04 | P1 | The total initial JS bundle (excluding lazy chunks) SHALL be ≤ **200 KB** gzipped. | **Met** — 194.7-196.1 KB on a local build of 2026-12-04; testnet not yet re-measured (see 7.7). |
| PERF-05 | P0 | Polling intervals SHALL be no more frequent than: 5s (mempool), 15s (Dashboard), block-time-adaptive (BlockFeed). | **Unmet** — Dashboard polls height and latest block every 5s; Block Feed uses a fixed 5s. |

### 7.2 Reliability

| ID | Priority | Requirement | Status |
|---|---|---|---|
| REL-01 | P0 | Failure of any single external API (Matcher, Data Service, ipinfo.io, Green Web Foundation) SHALL NOT crash the application. The affected feature SHALL degrade to an error state while other features remain operational. | **Unmet** — The app does not crash, but a Matcher failure shows an empty DEX table rather than an error state. |
| REL-02 | P0 | The global ErrorBoundary SHALL prevent white-screen crashes for any unhandled React rendering error. | **Met** |
| REL-03 | P1 | Sentry error reporting SHALL capture unhandled exceptions with source maps for production debugging. | **Unmet** — Sentry is wired but no scanner project, DSN or source-map upload is configured. |

### 7.3 Security

| ID | Priority | Requirement | Status |
|---|---|---|---|
| SEC-01 | P0 | The app server SHALL set `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Content-Security-Policy` that allows scripts by per-request nonce (no `unsafe-inline`) and limits `connect-src` to itself and the configured DCC endpoints. | **Unmet** — At this baseline the app CSP (`script-src 'self'`, no nonce) blocks hydration and Caddy overrides it with `unsafe-inline`. ECO-124 addresses this. |
| SEC-02 | P0 | All external API requests from the browser SHALL be proxied through first-party endpoints (`/api/geo/*`, `/api/greencheck/*`) — the browser SHALL NOT make direct requests to third-party origins. | **Unmet** — The browser calls the node, matcher and data service directly, loads OpenStreetMap tiles and an image from i.imgur.com. Not implemented (out of scope for ECO-154). |
| SEC-03 | P0 | No user-supplied data SHALL be rendered as raw HTML. All dynamic content SHALL be rendered via React's JSX (which escapes by default). | **Met** — The only raw script is the server-built runtime config, with `<` escaped. |
| SEC-04 | P1 | Static assets SHALL be served with long-lived cache headers (1 year for hashed filenames). HTML SHALL be served with `no-cache`. | **Unmet** — Hashed assets are `max-age=31536000, immutable`, but HTML responses carry no `Cache-Control`. |

### 7.4 Compatibility

| ID | Priority | Requirement | Status |
|---|---|---|---|
| COMPAT-01 | P0 | The application SHALL support the latest 2 major versions of Chrome, Firefox, Safari, and Edge. | **Unmet** — Playwright defines Chromium, Firefox and WebKit projects, but no run covering the latest two versions of the four browsers exists. |
| COMPAT-02 | P0 | The application SHALL be fully responsive from 320px (mobile) to 2560px (ultrawide) viewport widths. | **Unmet** — Measured 2026-12-02: no horizontal overflow at 2560px; at 320px Blocks (349px), Transaction detail (335px), Address (367px) and Unconfirmed Transactions (359px) overflow. |
| COMPAT-03 | P1 | The application SHALL respect `prefers-color-scheme` when theme is set to "System". | **Met** — Applies when the stored theme is System (see THEME-F-01). |

### 7.5 Deployment

| ID | Priority | Requirement | Status |
|---|---|---|---|
| DEPLOY-01 | P0 | The application SHALL be deployable as a multi-stage Docker image: Node.js build stage, then a non-root Node.js runtime stage running `react-router-serve`. | **Met** |
| DEPLOY-02 | P0 | The server SHALL render every route server-side and answer unknown URLs with a 404 page. | **Met** |
| DEPLOY-03 | P0 | Gzip compression SHALL be enabled for text/HTML/CSS/JS/JSON/SVG resources. | **Met** — Verified: `Content-Encoding: gzip` from `react-router-serve`. |

### 7.6 Testing

| ID | Priority | Requirement | Status |
|---|---|---|---|
| TEST-01 | P0 | Unit tests (Vitest) SHALL cover: ErrorBoundary behavior, LanguageContext switching, utility functions, and data formatting. | **Met** |
| TEST-02 | P1 | E2E tests (Playwright) SHALL cover: navigation between all tabs, search routing logic, and theme toggle persistence. | **Unmet** — No E2E covers search routing or theme persistence, and the scanner Playwright suite is not wired into CI. |
| TEST-03 | P0 | CI pipeline SHALL run: linting (Biome) → typechecking → unit tests → production build. All stages must pass before merge. | **Met** |

### 7.7 Measured Performance Baseline (2026-12-02)

Lighthouse 12.6.1 through `@lhci/cli` 0.15.1, mobile preset, median of 3 runs. "Script" is the transfer size of all JavaScript requested during the page load (gzip). Local runs used a `react-router-serve` build that includes the ECO-124 nonce CSP, pointed at testnet, on a developer macOS machine (two separate sessions; scores vary with machine load).

| Target | Page | Performance | Script | TTI |
|---|---|---|---|---|
| Local build, session 1 | Dashboard | 65 | 247 KB (247,111 B) | 4.4s |
| Local build, session 1 | Address | 61 | 257 KB (257,315 B) | 4.8s |
| Local build, session 1 | Transaction | 78 | 253 KB (252,841 B) | 4.1s |
| Local build, session 2 | Dashboard | 84 | 247 KB | 3.6s |
| Local build, session 2 | Address | 82 | 257 KB | 3.7s |
| Local build, session 2 | Transaction | 81 | 253 KB | 4.0s |
| testnet.decentralscan.com | Dashboard | 62 | 229 KB (229,396 B) | 4.2s |
| testnet.decentralscan.com | Address | 72 | 239 KB (239,479 B) | 4.0s |
| testnet.decentralscan.com | Transaction | 95 | 234 KB (234,024 B) | 2.6s |

#### After bundle reduction (2026-12-04)

| Target | Page | Performance | Script | TTI |
|---|---|---|---|---|
| Local build | Dashboard | 95 | 195 KB | 2.5s |
| Local build | Address | 94 | 196 KB | 2.5s |
| Local build | Transaction | 94 | 196 KB | 2.6s |

The reduction replaced the language menu, copy tooltip and address type filter with lighter controls, and merged small script files that the budgeted pages share. A DSN in `VITE_SENTRY_DSN` would add the Sentry SDK to this figure; no deployment sets one today.

Budgets gated by `.github/workflows/lighthouse-scanner.yml`: performance at least 85 and script at most 204,800 bytes (errors); TTI at most 3s and console errors (warnings). The 2026-12-02 builds in the first table did **not** meet the error budgets; the build of 2026-12-04 meets them. The gate keeps the original values.

Without the ECO-124 CSP change, a local `react-router-serve` build does not hydrate, so its Lighthouse numbers are not meaningful.

---

## 8. External Interfaces

### 8.1 DCC Node REST API

Base URL: `DCC_NODE_URL`.

| Endpoint | Method | Used By |
|---|---|---|
| `/blocks/height` | GET | Dashboard, Blocks, BlockFeed, DistributionTool, NetworkStatistics |
| `/blocks/last` | GET | Dashboard, BlockFeed |
| `/blocks/at/{height}` | GET | BlockDetail, BlockFeed (expanded) |
| `/blocks/{id}` | GET | BlockDetail (by signature) |
| `/blocks/headers/seq/{from}/{to}` | GET | Dashboard, Blocks, BlockFeed, NetworkStatistics, Asset (activity) |
| `/transactions/info/{id}` | GET | Transaction |
| `/transactions/unconfirmed/info/{id}` | GET | Transaction (fallback) |
| `/transactions/unconfirmed` | GET | UnconfirmedTransactions |
| `/transactions/address/{addr}/limit/{n}` | GET | Address, TransactionMap |
| `/assets/details/{id}` | GET | Asset, DistributionTool, DexPairs |
| `/assets/details` | POST | DexPairs (batch) |
| `/assets/balance/{addr}` | GET | Address |
| `/assets/nft/{addr}/limit/{n}` | GET | Address |
| `/assets/{id}/distribution/{height}` | GET | DistributionTool |
| `/leasing/active/{addr}` | GET | Address |
| `/peers/connected` | GET | Dashboard, Peers, NetworkMap, Sustainability, NetworkStatistics |
| `/peers/all` | GET | Peers, NetworkMap |
| `/peers/suspended` | GET | Peers |
| `/peers/blacklisted` | GET | Peers |
| `/node/status` | GET | Node, NetworkStatistics |
| `/node/version` | GET | Dashboard, Node, NetworkStatistics |
| `/rewards` | GET | (reserved) |

### 8.2 DEX Matcher API

Base URL: `DCC_MATCHER_URL`.

| Endpoint | Method | Used By |
|---|---|---|
| `/matcher/orderbook` | GET | DexPairs |

### 8.3 Data Service API

Base URL: `DCC_DATA_SERVICE_URL` (includes `/v0`).

| Endpoint | Method | Used By |
|---|---|---|
| `/v0/pairs/{amountAsset}/{priceAsset}` | GET | DexPairs |

### 8.4 Proxied Third-Party Services

| Path | Upstream | Provided by |
|---|---|---|
| `/api/geo/{ip}/json` | ipinfo.io | App resource route (`src/routes/api.geo.ip.ts`) |
| `/api/greencheck/{ip}` | api.thegreenwebfoundation.org | Caddy in deployments, Vite proxy in development |

---

## 9. Data Dictionary

### 9.1 Block Header

| Field | Type | Description |
|---|---|---|
| `height` | integer | Sequential block number |
| `signature` | string (Base58) | Unique block identifier / hash |
| `timestamp` | integer (Unix ms) | Block creation time |
| `generator` | string (Base58) | Address of the forging node |
| `transactionCount` | integer | Number of transactions in the block |
| `blocksize` | integer | Block size in bytes |
| `version` | integer | Block format version |
| `reference` | string (Base58) | Parent block signature |
| `reward` | integer | Block reward in smallest DC units |

### 9.2 Transaction

| Field | Type | Description |
|---|---|---|
| `id` | string (Base58) | Unique transaction identifier |
| `type` | integer | Transaction type code (1–18) |
| `version` | integer | Transaction format version |
| `timestamp` | integer (Unix ms) | Transaction creation time |
| `sender` | string (Base58) | Sender address |
| `senderPublicKey` | string (Base58) | Sender's public key |
| `fee` | integer | Fee in smallest DC units |
| `height` | integer \| undefined | Block height (undefined if unconfirmed) |
| `recipient` | string (Base58) | Recipient address (type-dependent) |
| `amount` | integer | Transfer amount in smallest units (type-dependent) |
| `assetId` | string \| null | Asset ID (null for native DCC) |

### 9.3 Asset Details

| Field | Type | Description |
|---|---|---|
| `assetId` | string (Base58) | Unique asset identifier |
| `name` | string | Human-readable asset name |
| `description` | string | Asset description text |
| `decimals` | integer (0–8) | Decimal places for display |
| `quantity` | integer | Total issued quantity in smallest units |
| `reissuable` | boolean | Whether additional units can be issued |
| `issuer` | string (Base58) | Address of the asset issuer |

### 9.4 Peer

| Field | Type | Description |
|---|---|---|
| `address` | string | IP:port of the peer |
| `declaredAddress` | string | Self-declared IP:port |
| `peerName` | string | Self-reported node name |
| `peerNonce` | integer | Unique peer session identifier |
| `applicationName` | string | Software name (e.g., "DCC") |
| `applicationVersion` | string | Software version triple |
| `lastSeen` | integer (Unix ms) | Last communication timestamp |

### 9.5 Node Status

| Field | Type | Description |
|---|---|---|
| `blockchainHeight` | integer | Current blockchain height |
| `stateHeight` | integer | Height of the state database |
| `updatedTimestamp` | integer (Unix ms) | Last state update time |
| `updatedDate` | string (ISO 8601) | Last state update date |

---

*End of Document*
