/**
 * Example: Get a swap quote without executing (read-only)
 *
 * This works without a seed phrase — useful for showing prices
 * before a user connects their wallet.
 *
 * Usage:
 *   JUPITER_API_KEY=your_key node example/quote.js
 */

import JupiterProtocolSolana from '../index.js'

const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'

async function main () {
  const { JUPITER_API_KEY } = process.env

  if (!JUPITER_API_KEY) {
    console.error('Set JUPITER_API_KEY environment variable')
    process.exit(1)
  }

  // Read-only account mock (no signing needed for quotes)
  const readOnlyAccount = {
    getAddress: async () => '7v91N7iZ9mNicL8WfG6cgSCKyRXydQjLh6UYBWwm6y1Q'
  }

  const jupiter = new JupiterProtocolSolana(readOnlyAccount, {
    apiKey: JUPITER_API_KEY
  })

  // Quote 1 SOL → USDC
  const solToUsdc = await jupiter.quoteSwap({
    tokenIn: SOL,
    tokenOut: USDC,
    tokenInAmount: 1_000_000_000n
  })
  console.log(`1 SOL → ${Number(solToUsdc.tokenOutAmount) / 1e6} USDC (fee: ${solToUsdc.fee} lamports)`)

  // Quote 1 SOL → USDT
  const solToUsdt = await jupiter.quoteSwap({
    tokenIn: SOL,
    tokenOut: USDT,
    tokenInAmount: 1_000_000_000n
  })
  console.log(`1 SOL → ${Number(solToUsdt.tokenOutAmount) / 1e6} USDT (fee: ${solToUsdt.fee} lamports)`)
}

main().catch(console.error)
