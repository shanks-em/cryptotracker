import { RedisService } from '../../config/redis.service';
export declare class PriceCacheService {
    private redis;
    constructor(redis: RedisService);
    getCurrentPrice(coingeckoId: string): Promise<number | null>;
    setCurrentPrice(coingeckoId: string, price: number): Promise<void>;
    getBulkPrices(coingeckoIds: string[]): Promise<Record<string, number>>;
    setBulkPrices(prices: Record<string, number>): Promise<void>;
}
