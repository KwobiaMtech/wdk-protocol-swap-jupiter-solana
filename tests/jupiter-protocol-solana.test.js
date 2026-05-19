// Copyright 2026 Patrick Oduro <oduro.kwabena.patrick@gmail.com>
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import test from 'brittle'
import JupiterProtocolSolana from '../src/jupiter-protocol-solana.js'

const SOL_MINT = 'So11111111111111111111111111111111111111112'
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

function createMockAccount (opts = {}) {
  return {
    getAddress: async () => opts.address || '7v91N7iZ9mNicL8WfG6cgSCKyRXydQjLh6UYBWwm6y1Q',
    signTransaction: opts.signTransaction || (async (tx) => tx),
    ...opts
  }
}

function createMockReadOnlyAccount (opts = {}) {
  return {
    getAddress: async () => opts.address || '7v91N7iZ9mNicL8WfG6cgSCKyRXydQjLh6UYBWwm6y1Q',
    ...opts
  }
}

test('constructor - throws without apiKey', (t) => {
  const account = createMockAccount()
  t.exception(() => new JupiterProtocolSolana(account, {}), /API key is required/)
  t.exception(() => new JupiterProtocolSolana(account), /API key is required/)
})

test('constructor - succeeds with apiKey', (t) => {
  const account = createMockAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })
  t.ok(protocol)
  t.is(protocol._config.apiKey, 'test-key')
})

test('constructor - stores optional config', (t) => {
  const account = createMockAccount()
  const config = {
    apiKey: 'test-key',
    swapMaxFee: 5000n,
    referralAccount: 'ref-account',
    referralFee: 100
  }
  const protocol = new JupiterProtocolSolana(account, config)
  t.is(protocol._config.swapMaxFee, 5000n)
  t.is(protocol._config.referralAccount, 'ref-account')
  t.is(protocol._config.referralFee, 100)
})

test('swap - throws with read-only account', async (t) => {
  const account = createMockReadOnlyAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  await t.exception(
    () => protocol.swap({ tokenIn: SOL_MINT, tokenOut: USDC_MINT, tokenInAmount: 1000000000n }),
    /non read-only account/
  )
})

test('swap - calls Jupiter order and execute endpoints', async (t) => {
  t.plan(6)

  const orderResponse = {
    inputMint: SOL_MINT,
    outputMint: USDC_MINT,
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: Buffer.from('mock-unsigned-tx').toString('base64'),
    requestId: 'req-123',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 1000
  }

  const executeResponse = {
    status: 'Success',
    signature: '5xGh7...mockTxHash',
    code: 0,
    inputAmountResult: '1000000000',
    outputAmountResult: '150500000'
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, opts) => {
    if (url.includes('/order')) {
      t.ok(url.includes(`inputMint=${SOL_MINT}`))
      t.ok(url.includes(`outputMint=${USDC_MINT}`))
      return { ok: true, json: async () => orderResponse }
    }
    if (url.includes('/execute')) {
      const body = JSON.parse(opts.body)
      t.is(body.requestId, 'req-123')
      t.ok(body.signedTransaction)
      return { ok: true, json: async () => executeResponse }
    }
  }

  const account = createMockAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  const result = await protocol.swap({
    tokenIn: SOL_MINT,
    tokenOut: USDC_MINT,
    tokenInAmount: 1000000000n
  })

  t.is(result.hash, '5xGh7...mockTxHash')
  t.is(result.tokenOutAmount, 150500000n)

  globalThis.fetch = originalFetch
})

test('swap - throws when fee exceeds swapMaxFee', async (t) => {
  const orderResponse = {
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: Buffer.from('mock-tx').toString('base64'),
    requestId: 'req-456',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 5000
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => orderResponse })

  const account = createMockAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key', swapMaxFee: 5000n })

  await t.exception(
    () => protocol.swap({ tokenIn: SOL_MINT, tokenOut: USDC_MINT, tokenInAmount: 1000000000n }),
    /Exceeded maximum fee/
  )

  globalThis.fetch = originalFetch
})

test('swap - throws when Jupiter returns no transaction', async (t) => {
  const orderResponse = {
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: null,
    requestId: 'req-789',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 1000,
    errorCode: 1,
    errorMessage: 'Insufficient funds'
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => orderResponse })

  const account = createMockAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  await t.exception(
    () => protocol.swap({ tokenIn: SOL_MINT, tokenOut: USDC_MINT, tokenInAmount: 1000000000n }),
    /Insufficient funds/
  )

  globalThis.fetch = originalFetch
})

test('swap - throws when execute returns Failed', async (t) => {
  const orderResponse = {
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: Buffer.from('mock-tx').toString('base64'),
    requestId: 'req-fail',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 1000
  }

  const executeResponse = {
    status: 'Failed',
    signature: '',
    code: -1000,
    error: 'Failed to land on network'
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    if (url.includes('/order')) return { ok: true, json: async () => orderResponse }
    return { ok: true, json: async () => executeResponse }
  }

  const account = createMockAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  await t.exception(
    () => protocol.swap({ tokenIn: SOL_MINT, tokenOut: USDC_MINT, tokenInAmount: 1000000000n }),
    /Failed to land/
  )

  globalThis.fetch = originalFetch
})

test('quoteSwap - returns fee and amounts without executing', async (t) => {
  const orderResponse = {
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: null,
    requestId: 'req-quote',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 1000
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    t.absent(url.includes('taker='), 'should not include taker for quote-only')
    return { ok: true, json: async () => orderResponse }
  }

  const account = createMockReadOnlyAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  const quote = await protocol.quoteSwap({
    tokenIn: SOL_MINT,
    tokenOut: USDC_MINT,
    tokenInAmount: 1000000000n
  })

  t.is(quote.fee, 6000n)
  t.is(quote.tokenInAmount, 1000000000n)
  t.is(quote.tokenOutAmount, 150000000n)
  t.absent(quote.hash)

  globalThis.fetch = originalFetch
})

test('quoteSwap - passes referral params', async (t) => {
  t.plan(2)

  const orderResponse = {
    inAmount: '1000000000',
    outAmount: '150000000',
    transaction: null,
    requestId: 'req-ref',
    feeBps: 50,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 1000
  }

  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    t.ok(url.includes('referralAccount=my-ref'))
    t.ok(url.includes('referralFee=100'))
    return { ok: true, json: async () => orderResponse }
  }

  const account = createMockReadOnlyAccount()
  const protocol = new JupiterProtocolSolana(account, {
    apiKey: 'test-key',
    referralAccount: 'my-ref',
    referralFee: 100
  })

  await protocol.quoteSwap({
    tokenIn: SOL_MINT,
    tokenOut: USDC_MINT,
    tokenInAmount: 1000000000n
  })

  globalThis.fetch = originalFetch
})

test('_getOrder - throws on HTTP error', async (t) => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: false,
    status: 429,
    text: async () => 'Rate limited'
  })

  const account = createMockReadOnlyAccount()
  const protocol = new JupiterProtocolSolana(account, { apiKey: 'test-key' })

  await t.exception(
    () => protocol.quoteSwap({ tokenIn: SOL_MINT, tokenOut: USDC_MINT, tokenInAmount: 1000000000n }),
    /Jupiter API error \(429\)/
  )

  globalThis.fetch = originalFetch
})
