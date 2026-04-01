import { Injectable } from '@nestjs/common';
import { RedisService } from '../../config/redis.service';

const TTL_SECONDS   = 5 * 60; // 5 minutes
const PRICE_PREFIX  = 'price:current:';

@Injectable()
export class PriceCacheService {
  constructor(private redis: RedisService) {}

  /**
   * Retourne le prix d'un asset depuis le cache Redis (ou null si absent)
   */
  async getCurrentPrice(coingeckoId: string): Promise<number | null> {
    const value = await this.redis.get(`${PRICE_PREFIX}${coingeckoId}`);
    return value !== null ? parseFloat(value) : null;
  }

  /**
   * Stocke le prix d'un asset en cache avec TTL de 5 minutes
   */
  async setCurrentPrice(coingeckoId: string, price: number): Promise<void> {
    await this.redis.set(`${PRICE_PREFIX}${coingeckoId}`, price.toString(), TTL_SECONDS);
  }

  /**
   * Récupère les prix de plusieurs assets en une seule requête Redis (MGET)
   */
  async getBulkPrices(coingeckoIds: string[]): Promise<Record<string, number>> {
    if (coingeckoIds.length === 0) return {};

    const keys   = coingeckoIds.map((id) => `${PRICE_PREFIX}${id}`);
    const values = await this.redis.mget(keys);

    return coingeckoIds.reduce<Record<string, number>>((acc, id, index) => {
      const val = values[index];
      if (val !== null) acc[id] = parseFloat(val);
      return acc;
    }, {});
  }

  /**
   * Stocke les prix de plusieurs assets en une seule opération pipeline
   */
  async setBulkPrices(prices: Record<string, number>): Promise<void> {
    const pairs: Record<string, string> = {};
    for (const [id, price] of Object.entries(prices)) {
      pairs[`${PRICE_PREFIX}${id}`] = price.toString();
    }
    await this.redis.mset(pairs, TTL_SECONDS);
  }
}
