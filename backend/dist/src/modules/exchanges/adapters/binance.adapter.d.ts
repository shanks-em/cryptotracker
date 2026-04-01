import { IExchangeAdapter, ExchangeBalance, ExchangeTransaction } from './exchange.adapter';
export declare class BinanceAdapter implements IExchangeAdapter {
    readonly name = "BINANCE";
    private readonly baseUrl;
    private readonly logger;
    private sign;
    private request;
    validateCredentials(apiKey: string, apiSecret: string): Promise<boolean>;
    fetchBalances(apiKey: string, apiSecret: string): Promise<ExchangeBalance[]>;
    fetchTransactions(apiKey: string, apiSecret: string): Promise<ExchangeTransaction[]>;
}
