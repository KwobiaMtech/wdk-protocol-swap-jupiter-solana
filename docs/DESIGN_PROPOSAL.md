# Module Design & Proposal

## wdk-protocol-swap-jupiter-solana

**Author:** Patrick Oduro  
**Date:** May 19, 2026  
**Bounty:** WDK Module (1,500 USDt)  
**Repository:** https://github.com/KwobiaMtech/wdk-protocol-swap-jupiter-solana

---

## 1. Problem Statement

WDK currently has only one swap module — Velora for EVM chains. There is no swap capability for Solana, despite WDK already supporting Solana wallets (`@tetherto/wdk-wallet-solana`). Developers building Solana-based wallet apps with WDK must implement custom swap integrations from scratch.

## 2. Proposed Solution

A WDK protocol module that integrates **Jupiter**, Solana's dominant DEX meta-aggregator (~80% of Solana DEX volume), enabling token swaps across 1000+ SPL tokens through 20+ DEXs (Raydium, Orca, Meteora, etc.).

**Package name:** `wdk-protocol-swap-jupiter-solana`  
**Module type:** Swap Protocol  
**Target blockchain:** Solana

## 3. Interface Design

The module extends `SwapProtocol` from `@tetherto/wdk-wallet/protocols`, implementing the standard WDK swap interface:

```js
class JupiterProtocolSolana extends SwapProtocol {
  constructor(account, config)  // WDK wallet account + Jupiter config
  async swap(options)           // Execute a token swap → SwapResult
  async quoteSwap(options)      // Get quote without executing → Omit<SwapResult, 'hash'>
}
```

### SwapOptions (input)

| Field | Type | Description |
|-------|------|-------------|
| `tokenIn` | `string` | Input token mint address |
| `tokenOut` | `string` | Output token mint address |
| `tokenInAmount` | `bigint` | Amount to sell (base units) |
| `tokenOutAmount` | `bigint` | Amount to buy (alternative to tokenInAmount) |
| `to` | `string?` | Recipient address (defaults to self) |

### SwapResult (output)

| Field | Type | Description |
|-------|------|-------------|
| `hash` | `string` | Transaction signature |
| `fee` | `bigint` | Transaction fee (lamports) |
| `tokenInAmount` | `bigint` | Actual input consumed |
| `tokenOutAmount` | `bigint` | Actual output received |

### JupiterProtocolConfig

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `apiKey` | `string` | Yes | Jupiter API key |
| `swapMaxFee` | `bigint` | No | Abort if fee exceeds this |
| `referralAccount` | `string` | No | Integrator fee account |
| `referralFee` | `number` | No | Fee in basis points (50–255) |

## 4. Architecture & Flow

```
┌─────────────────────────────────────────────────────┐
│  Developer App                                       │
├─────────────────────────────────────────────────────┤
│  wdk-protocol-swap-jupiter-solana                    │
│  ┌───────────┐   ┌──────────┐   ┌───────────────┐  │
│  │ quoteSwap │   │   swap   │   │  _signTx      │  │
│  └─────┬─────┘   └────┬─────┘   └───────┬───────┘  │
│        │               │                 │          │
├────────┼───────────────┼─────────────────┼──────────┤
│        ▼               ▼                 ▼          │
│  Jupiter API      Jupiter API     WDK Solana Wallet │
│  GET /order       POST /execute   account.signTx()  │
└─────────────────────────────────────────────────────┘
```

**Swap execution flow:**
1. Call Jupiter `/swap/v2/order` with token pair + amount → get unsigned transaction
2. Sign transaction using WDK Solana wallet account
3. Submit signed transaction to Jupiter `/swap/v2/execute` → managed landing
4. Return transaction hash + actual amounts

**Quote flow:**
1. Call Jupiter `/swap/v2/order` without `taker` param → get pricing only
2. Return fee estimate + expected amounts (no execution)

## 5. Compatibility Analysis

| Requirement | Status |
|-------------|--------|
| Extends `SwapProtocol` from `@tetherto/wdk-wallet/protocols` | ✅ |
| Works with `@tetherto/wdk-wallet-solana` accounts | ✅ |
| Compatible with Bare runtime (`bare.js` entry point) | ✅ |
| ESM module with `"type": "module"` | ✅ |
| No Node.js-specific APIs (uses `fetch`, `Buffer`) | ✅ |
| Follows WDK naming convention (`wdk-protocol-swap-*`) | ✅ |
| No modifications to WDK core | ✅ |

### Dependencies

| Package | Purpose |
|---------|---------|
| `@tetherto/wdk-wallet` | Base `SwapProtocol` class + type definitions |
| `bare-node-runtime` | Bare runtime compatibility layer |

No additional runtime dependencies. Jupiter interaction uses native `fetch`.

## 6. Testing Strategy

- **Framework:** brittle (as required by bounty)
- **Approach:** Unit tests with mocked `fetch` to simulate Jupiter API responses
- **Coverage areas:**
  - Constructor validation (API key required)
  - Successful swap flow (order → sign → execute)
  - Successful quote flow (order without taker)
  - Fee cap enforcement (`swapMaxFee`)
  - Error handling (HTTP errors, failed execution, insufficient funds)
  - Referral parameter forwarding
- **Current status:** 11 tests, 25 assertions, all passing

## 7. Deliverables

| # | Deliverable | Status |
|---|-------------|--------|
| 1 | Public GitHub repository | ✅ [Link](https://github.com/KwobiaMtech/wdk-protocol-swap-jupiter-solana) |
| 2 | Module source code | ✅ `src/jupiter-protocol-solana.js` |
| 3 | TypeScript definitions | ✅ `types/` |
| 4 | Automated test suite (brittle) | ✅ 11 tests passing |
| 5 | Documentation (README) | ✅ Overview, install, config, usage, API reference |
| 6 | Example scripts | ✅ `example/quote.js`, `example/swap.js` |
| 7 | Demo video | 🔲 Pending |
| 8 | PR to Tether repo | 🔲 Pending |

## 8. Timeline

| Milestone | Description | Target |
|-----------|-------------|--------|
| M1 | Design & Proposal (this document) | ✅ Complete |
| M2 | Implementation & Testing | ✅ Complete |
| M3 | Demo video + PR submission | Week of May 26, 2026 |

## 9. Why Jupiter?

- **Market dominance:** ~80% of Solana DEX volume
- **Best execution:** Aggregates 20+ DEXs + RFQ market makers
- **Managed landing:** Jupiter handles transaction submission, MEV protection, and retry logic
- **Gasless support:** Automatic for qualifying swaps
- **Clear gap:** WDK has zero non-EVM swap modules
- **CLI signal:** `create-wdk-module` uses `jupiter-solana` as its example swap module name
