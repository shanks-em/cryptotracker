export interface ExchangeBalance {
    asset: string;
    free: number;
    locked: number;
    total: number;
}
export interface ExchangeTransaction {
    symbol: string;
    type: 'BUY' | 'SELL';
    quantity: number;
    priceUsd: number;
    feeAmount: number;
    feeAsset: string;
    executedAt: Date;
    exchangeRef: string;
}
export interface IExchangeAdapter {
    readonly name: string;
    validateCredentials(apiKey: string, apiSecret: string, passphrase?: string): Promise<boolean>;
    fetchBalances(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeBalance[]>;
    fetchTransactions(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeTransaction[]>;
}
