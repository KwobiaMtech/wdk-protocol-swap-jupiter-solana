export default class JupiterProtocolSolana extends SwapProtocol {
    /**
     * Creates a new read-only interface to the Jupiter protocol for the Solana blockchain.
     *
     * @overload
     * @param {IWalletAccountReadOnly} account - The wallet account to use to interact with the protocol.
     * @param {JupiterProtocolConfig} config - The Jupiter protocol configuration.
     */
    constructor(account: IWalletAccountReadOnly, config: JupiterProtocolConfig);
    /**
     * Creates a new interface to the Jupiter protocol for the Solana blockchain.
     *
     * @overload
     * @param {IWalletAccount} account - The wallet account to use to interact with the protocol.
     * @param {JupiterProtocolConfig} config - The Jupiter protocol configuration.
     */
    constructor(account: IWalletAccount, config: JupiterProtocolConfig);
    /**
     * The Jupiter protocol configuration.
     *
     * @protected
     * @type {JupiterProtocolConfig}
     */
    protected _config: JupiterProtocolConfig;
    /**
     * Swaps a pair of tokens.
     *
     * @param {SwapOptions} options - The swap's options.
     * @returns {Promise<SwapResult>} The swap's result.
     */
    swap(options: SwapOptions): Promise<SwapResult>;
    /**
     * Quotes the costs of a swap operation.
     *
     * @param {SwapOptions} options - The swap's options.
     * @returns {Promise<Omit<SwapResult, 'hash'>>} The swap's quote.
     */
    quoteSwap(options: SwapOptions): Promise<Omit<SwapResult, 'hash'>>;
}
export type IWalletAccount = import("@tetherto/wdk-wallet").IWalletAccount;
export type IWalletAccountReadOnly = import("@tetherto/wdk-wallet").IWalletAccountReadOnly;
export type SwapOptions = import("@tetherto/wdk-wallet/protocols").SwapOptions;
export type SwapResult = import("@tetherto/wdk-wallet/protocols").SwapResult;
export type JupiterProtocolConfig = {
    /** Jupiter API key (get one at https://developers.jup.ag/portal). */
    apiKey: string;
    /** The maximum fee amount for swap operations. */
    swapMaxFee?: number | bigint;
    /** Referral account for integrator fees. */
    referralAccount?: string;
    /** Referral fee in basis points (50-255). */
    referralFee?: number;
};
export type JupiterOrderResponse = {
    inputMint: string;
    outputMint: string;
    inAmount: string;
    outAmount: string;
    transaction: string | null;
    requestId: string;
    feeBps: number;
    signatureFeeLamports: number;
    prioritizationFeeLamports: number;
    errorCode?: number;
    errorMessage?: string;
};
export type JupiterExecuteResponse = {
    status: 'Success' | 'Failed';
    signature: string;
    code: number;
    error?: string;
    inputAmountResult?: string;
    outputAmountResult?: string;
};
import { SwapProtocol } from '@tetherto/wdk-wallet/protocols';
