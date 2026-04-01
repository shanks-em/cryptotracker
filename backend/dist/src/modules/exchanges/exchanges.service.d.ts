import { PrismaService } from '../../config/prisma.service';
import { BinanceAdapter } from './adapters/binance.adapter';
import { KuCoinAdapter } from './adapters/kucoin.adapter';
import { ExchangeName } from '@prisma/client';
export declare class ExchangesService {
    private prisma;
    private binanceAdapter;
    private kucoinAdapter;
    private readonly logger;
    private readonly adapters;
    constructor(prisma: PrismaService, binanceAdapter: BinanceAdapter, kucoinAdapter: KuCoinAdapter);
    validateCredentials(exchange: ExchangeName, apiKey: string, apiSecret: string, passphrase?: string): Promise<boolean>;
    syncPortfolio(portfolioId: string): Promise<void>;
}
