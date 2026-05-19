# Examples

## quote.js — Get swap prices (read-only)

No wallet needed. Shows current swap rates from Jupiter.

```bash
JUPITER_API_KEY=your_key node example/quote.js
```

Output:
```
1 SOL → 168.42 USDC (fee: 6000 lamports)
1 SOL → 168.38 USDT (fee: 6000 lamports)
```

## swap.js — Execute a token swap

Swaps 0.1 SOL → USDC using a WDK Solana wallet.

```bash
JUPITER_API_KEY=your_key \
SEED_PHRASE="your twelve word mnemonic phrase here" \
node example/swap.js
```

Output:
```
Wallet: 7v91N7iZ9mNicL8WfG6cgSCKyRXydQjLh6UYBWwm6y1Q

Quoting swap: 0.1 SOL → USDC...
  Expected output: 16842000 USDC base units
  Fee: 6000 lamports

Executing swap...
  Tx: https://solscan.io/tx/5xGh7...
  Sold: 100000000 lamports
  Received: 16845000 USDC base units
  Fee: 6000 lamports
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `JUPITER_API_KEY` | Yes | Free key from [developers.jup.ag/portal](https://developers.jup.ag/portal) |
| `SEED_PHRASE` | swap.js only | 12 or 24-word BIP-39 mnemonic |
| `SOLANA_RPC` | No | Custom RPC endpoint (defaults to mainnet) |
