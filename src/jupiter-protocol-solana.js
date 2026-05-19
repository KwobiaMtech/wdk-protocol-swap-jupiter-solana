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

'use strict'

import { SwapProtocol } from '@tetherto/wdk-wallet/protocols'

/** @typedef {import('@tetherto/wdk-wallet').IWalletAccount} IWalletAccount */
/** @typedef {import('@tetherto/wdk-wallet').IWalletAccountReadOnly} IWalletAccountReadOnly */

/** @typedef {import('@tetherto/wdk-wallet/protocols').SwapOptions} SwapOptions */
/** @typedef {import('@tetherto/wdk-wallet/protocols').SwapResult} SwapResult */

const JUPITER_API_BASE = 'https://api.jup.ag/swap/v2'

/**
 * @typedef {Object} JupiterProtocolConfig
 * @property {number | bigint} [swapMaxFee] - The maximum fee amount for swap operations.
 * @property {string} apiKey - Jupiter API key (get one at https://developers.jup.ag/portal).
 * @property {string} [referralAccount] - Referral account for integrator fees.
 * @property {number} [referralFee] - Referral fee in basis points (50-255).
 */

/**
 * @typedef {Object} JupiterOrderResponse
 * @property {string} inputMint
 * @property {string} outputMint
 * @property {string} inAmount
 * @property {string} outAmount
 * @property {string | null} transaction
 * @property {string} requestId
 * @property {number} feeBps
 * @property {number} signatureFeeLamports
 * @property {number} prioritizationFeeLamports
 * @property {number} [errorCode]
 * @property {string} [errorMessage]
 */

/**
 * @typedef {Object} JupiterExecuteResponse
 * @property {'Success' | 'Failed'} status
 * @property {string} signature
 * @property {number} code
 * @property {string} [error]
 * @property {string} [inputAmountResult]
 * @property {string} [outputAmountResult]
 */

export default class JupiterProtocolSolana extends SwapProtocol {
  /**
   * Creates a new read-only interface to the Jupiter protocol for the Solana blockchain.
   *
   * @overload
   * @param {IWalletAccountReadOnly} account - The wallet account to use to interact with the protocol.
   * @param {JupiterProtocolConfig} config - The Jupiter protocol configuration.
   */

  /**
   * Creates a new interface to the Jupiter protocol for the Solana blockchain.
   *
   * @overload
   * @param {IWalletAccount} account - The wallet account to use to interact with the protocol.
   * @param {JupiterProtocolConfig} config - The Jupiter protocol configuration.
   */
  constructor (account, config) {
    super(account, config)

    if (!config || !config.apiKey) {
      throw new Error('Jupiter API key is required. Get one at https://developers.jup.ag/portal')
    }

    /**
     * @protected
     * @type {JupiterProtocolConfig}
     */
    this._config = config
  }

  /**
   * Swaps a pair of tokens.
   *
   * @param {SwapOptions} options - The swap's options.
   * @returns {Promise<SwapResult>} The swap's result.
   */
  async swap (options) {
    if (!this._account.signTransaction) {
      throw new Error("The 'swap(options)' method requires the protocol to be initialized with a non read-only account.")
    }

    const order = await this._getOrder(options, true)

    if (!order.transaction) {
      throw new Error(order.errorMessage || 'No transaction returned from Jupiter')
    }

    const fee = BigInt(order.signatureFeeLamports + order.prioritizationFeeLamports)

    if (this._config.swapMaxFee !== undefined && fee >= this._config.swapMaxFee) {
      throw new Error('Exceeded maximum fee cost for swap operation.')
    }

    const signedTransaction = await this._signTransaction(order.transaction)
    const result = await this._execute(signedTransaction, order.requestId)

    if (result.status !== 'Success') {
      throw new Error(`Swap failed (code ${result.code}): ${result.error || 'Unknown error'}`)
    }

    return {
      hash: result.signature,
      fee,
      tokenInAmount: BigInt(result.inputAmountResult || order.inAmount),
      tokenOutAmount: BigInt(result.outputAmountResult || order.outAmount)
    }
  }

  /**
   * Quotes the costs of a swap operation.
   *
   * @param {SwapOptions} options - The swap's options.
   * @returns {Promise<Omit<SwapResult, 'hash'>>} The swap's quote.
   */
  async quoteSwap (options) {
    const order = await this._getOrder(options, false)

    return {
      fee: BigInt(order.signatureFeeLamports + order.prioritizationFeeLamports),
      tokenInAmount: BigInt(order.inAmount),
      tokenOutAmount: BigInt(order.outAmount)
    }
  }

  /**
   * Gets a swap order from Jupiter.
   *
   * @private
   * @param {SwapOptions} options
   * @param {boolean} includeTx - Whether to include a signable transaction.
   * @returns {Promise<JupiterOrderResponse>}
   */
  async _getOrder (options, includeTx) {
    const { tokenIn, tokenOut, tokenInAmount, tokenOutAmount, to } = options

    const params = new URLSearchParams({
      inputMint: tokenIn,
      outputMint: tokenOut,
      amount: String(tokenInAmount || tokenOutAmount)
    })

    if (includeTx) {
      const taker = to || await this._account.getAddress()
      params.set('taker', taker)
    }

    if (this._config.referralAccount) {
      params.set('referralAccount', this._config.referralAccount)
    }

    if (this._config.referralFee) {
      params.set('referralFee', String(this._config.referralFee))
    }

    const response = await fetch(`${JUPITER_API_BASE}/order?${params}`, {
      headers: { 'x-api-key': this._config.apiKey }
    })

    if (!response.ok) {
      const body = await response.text()
      throw new Error(`Jupiter API error (${response.status}): ${body}`)
    }

    return response.json()
  }

  /**
   * Signs a base64-encoded transaction using the wallet account.
   *
   * @private
   * @param {string} base64Transaction - The unsigned transaction from Jupiter.
   * @returns {Promise<string>} The signed transaction as base64.
   */
  async _signTransaction (base64Transaction) {
    const txBytes = Buffer.from(base64Transaction, 'base64')
    const signed = await this._account.signTransaction(txBytes)
    return Buffer.from(signed).toString('base64')
  }

  /**
   * Submits a signed transaction to Jupiter for execution.
   *
   * @private
   * @param {string} signedTransaction - The signed transaction as base64.
   * @param {string} requestId - The request ID from the order response.
   * @returns {Promise<JupiterExecuteResponse>}
   */
  async _execute (signedTransaction, requestId) {
    const response = await fetch(`${JUPITER_API_BASE}/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this._config.apiKey
      },
      body: JSON.stringify({ signedTransaction, requestId })
    })

    if (!response.ok) {
      const body = await response.text()
      throw new Error(`Jupiter execute error (${response.status}): ${body}`)
    }

    return response.json()
  }
}
