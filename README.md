# wdk-protocol-swap-jupiter-solana

A WDK protocol module for swapping tokens on Solana using the [Jupiter](https://jup.ag) DEX meta-aggregator. Jupiter routes swaps across 20+ DEXs and market makers for best execution.

## Features

- **Token Swapping**: Execute token swaps through Jupiter on Solana
- **Quote-Only Mode**: Get swap quotes without executing (works with read-only accounts)
- **Gasless Support**: Automatic gasless swaps when conditions are met (handled by Jupiter)
- **Fee Controls**: Optional `swapMaxFee` to cap transaction costs
- **Integrator Fees**: Earn referral fees on swaps through your integration
- **Bare Runtime Compatible**: Works in Node.js and Bare runtime environments

## Installation

```bash
npm install wdk-protocol-swap-jupiter-solana
```

## Prerequisites

1. A Jupiter API key — get one free at [developers.jup.ag/portal](https://developers.jup.ag/portal)
2. A WDK Solana wallet account (`@tetherto/wdk-wallet-solana`)

## Configuration

| Option | Type | Required | Description |
|--------|------|----------|-------------|
| `apiKey` | `string` | Yes | Jupiter API key |
| `swapMaxFee` | `number \| bigint` | No | Maximum fee in lamports. Swap aborts if exceeded. |
| `referralAccount` | `string` | No | Referral account for integrator fees |
| `referralFee` | `number` | No | Referral fee in basis points (50–255) |

## Usage

### Basic Setup

```js
import WDK from '@tetherto/wdk'
import WalletManagerSolana from '@tetherto/wdk-wallet-solana'
import JupiterProtocolSolana from 'wdk-protocol-swap-jupiter-solana'

const wdk = new WDK(seedPhrase)
  .registerWallet('solana', WalletManagerSolana, {
    provider: 'https://api.mainnet-beta.solana.com'
  })

const account = await wdk.getAccount('solana', 0)

const jupiter = new JupiterProtocolSolana(account, {
  apiKey: 'YOUR_JUPITER_API_KEY'
})
```

### Get a Quote

```js
const quote = await jupiter.quoteSwap({
  tokenIn: 'So11111111111111111111111111111111111111112',  // SOL
  tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  tokenInAmount: 1_000_000_000n // 1 SOL
})

console.log(`Expected output: ${quote.tokenOutAmount} USDC base units`)
console.log(`Fee: ${quote.fee} lamports`)
```

### Execute a Swap

```js
const result = await jupiter.swap({
  tokenIn: 'So11111111111111111111111111111111111111112',
  tokenOut: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  tokenInAmount: 1_000_000_000n
})

console.log(`Tx: https://solscan.io/tx/${result.hash}`)
console.log(`Swapped ${result.tokenInAmount} → ${result.tokenOutAmount}`)
```

### With Fee Cap

```js
const jupiter = new JupiterProtocolSolana(account, {
  apiKey: 'YOUR_KEY',
  swapMaxFee: 10_000n // abort if fee exceeds 10,000 lamports
})
```

### With Integrator Fees

```js
const jupiter = new JupiterProtocolSolana(account, {
  apiKey: 'YOUR_KEY',
  referralAccount: 'YOUR_REFERRAL_ACCOUNT',
  referralFee: 50 // 0.5% (50 bps)
})
```

## API Reference

### `new JupiterProtocolSolana(account, config)`

Creates a new Jupiter swap protocol instance.

- `account` — A WDK Solana wallet account (full or read-only)
- `config` — `JupiterProtocolConfig` object (see Configuration)

### `swap(options): Promise<SwapResult>`

Executes a token swap. Requires a non-read-only account.

**Options (`SwapOptions`):**

| Field | Type | Description |
|-------|------|-------------|
| `tokenIn` | `string` | Input token mint address |
| `tokenOut` | `string` | Output token mint address |
| `tokenInAmount` | `bigint` | Amount to sell (in base units) — use this OR `tokenOutAmount` |
| `tokenOutAmount` | `bigint` | Amount to buy (in base units) — use this OR `tokenInAmount` |
| `to` | `string` | (Optional) Recipient address. Defaults to the account's own address. |

**Returns (`SwapResult`):**

| Field | Type | Description |
|-------|------|-------------|
| `hash` | `string` | Transaction signature |
| `fee` | `bigint` | Transaction fee in lamports |
| `tokenInAmount` | `bigint` | Actual input amount consumed |
| `tokenOutAmount` | `bigint` | Actual output amount received |

### `quoteSwap(options): Promise<Omit<SwapResult, 'hash'>>`

Gets a swap quote without executing. Works with read-only accounts.

Same options as `swap()`. Returns `fee`, `tokenInAmount`, and `tokenOutAmount` (no `hash`).

## How It Works

1. **Order** — Calls Jupiter's `/swap/v2/order` endpoint with the token pair and amount
2. **Sign** — Signs the returned transaction using the WDK wallet account
3. **Execute** — Submits the signed transaction to Jupiter's `/swap/v2/execute` for managed landing

Jupiter handles routing, slippage protection, MEV protection, and transaction landing.

## Development

```bash
npm install
npm test
npm run lint
```

## License

Apache-2.0
