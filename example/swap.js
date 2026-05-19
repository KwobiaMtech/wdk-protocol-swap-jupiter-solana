/**
 * Example: Swap SOL → USDC using Jupiter on Solana via WDK
 *
 * Prerequisites:
 *   1. npm install @tetherto/wdk @tetherto/wdk-wallet-solana
 *   2. Set environment variables:
 *      - JUPITER_API_KEY: Get one at https://developers.jup.ag/portal
 *      - SEED_PHRASE: Your 12 or 24-word mnemonic
 *      - SOLANA_RPC: (optional) RPC endpoint, defaults to mainnet
 */

import WDK from '@tetherto/wdk'
import WalletManagerSolana from '@tetherto/wdk-wallet-solana'
import JupiterProtocolSolana from '../index.js'

// Token mint addresses
const SOL = 'So11111111111111111111111111111111111111112'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

async function main () {
  const { JUPITER_API_KEY, SEED_PHRASE, SOLANA_RPC } = process.env

  if (!JUPITER_API_KEY || !SEED_PHRASE) {
    console.error('Set JUPITER_API_KEY and SEED_PHRASE environment variables')
    process.exit(1)
  }

  // 1. Initialize WDK with Solana wallet
  const wdk = new WDK(SEED_PHRASE)
    .registerWallet('solana', WalletManagerSolana, {
      provider: SOLANA_RPC || 'https://api.mainnet-beta.solana.com'
    })

  const account = await wdk.getAccount('solana', 0)
  const address = await account.getAddress()
  console.log(`Wallet: ${address}`)

  // 2. Create Jupiter swap protocol instance
  const jupiter = new JupiterProtocolSolana(account, {
    apiKey: JUPITER_API_KEY
  })

  // 3. Get a quote (no transaction executed)
  const amount = 100_000_000n // 0.1 SOL in lamports
  console.log(`\nQuoting swap: 0.1 SOL → USDC...`)

  const quote = await jupiter.quoteSwap({
    tokenIn: SOL,
    tokenOut: USDC,
    tokenInAmount: amount
  })

  console.log(`  Expected output: ${quote.tokenOutAmount} USDC base units`)
  console.log(`  Fee: ${quote.fee} lamports`)

  // 4. Execute the swap
  console.log(`\nExecuting swap...`)

  const result = await jupiter.swap({
    tokenIn: SOL,
    tokenOut: USDC,
    tokenInAmount: amount
  })

  console.log(`  Tx: https://solscan.io/tx/${result.hash}`)
  console.log(`  Sold: ${result.tokenInAmount} lamports`)
  console.log(`  Received: ${result.tokenOutAmount} USDC base units`)
  console.log(`  Fee: ${result.fee} lamports`)
}

main().catch(console.error)
