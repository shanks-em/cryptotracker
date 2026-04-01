import { IExchangeAdapter, ExchangeBalance, ExchangeTransaction } from './exchange.adapter';
export declare class KuCoinAdapter implements IExchangeAdapter {
    readonly name = "KUCOIN";
    private readonly baseUrl;
    private readonly logger;
    private sign;
    private request;
    validateCredentials(apiKey: string, apiSecret: string, passphrase?: string): Promise<boolean>;
    fetchBalances(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeBalance[]>;
    fetchTransactions(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeTransaction[]>;
}
