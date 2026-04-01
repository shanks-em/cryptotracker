import { PrismaService } from '../../config/prisma.service';
import { PriceCacheService } from './price.cache.service';
export interface CoinGeckoSearchResult {
    id: string;
    symbol: string;
    name: string;
    thumb: string;
}
export declare class PriceService {
    private prisma;
    private cache;
    private readonly logger;
    private readonly baseUrl;
    private readonly apiKey?;
    constructor(prisma: PrismaService, cache: PriceCacheService);
    getPrice(coingeckoId: string): Promise<number>;
    getBulkPrices(coingeckoIds: string[]): Promise<Record<string, number>>;
    refreshPrices(coingeckoIds?: string[]): Promise<void>;
    searchAssets(query: string): Promise<CoinGeckoSearchResult[]>;
    getOrCreateAsset(coingeckoId: string): Promise<{
        symbol: string;
        id: string;
        coingeckoId: string;
        name: string;
        iconUrl: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    private fetchFromCoinGecko;
    private fetchAndPersist;
    private getHeaders;
    private sleep;
}
