import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../../config/prisma.service';
import { PriceCacheService } from './price.cache.service';

interface CoinGeckoPrice {
  usd:            number;
  usd_24h_change: number;
  usd_market_cap: number;
  usd_24h_vol:    number;
}

export interface CoinGeckoSearchResult {
  id:     string;
  symbol: string;
  name:   string;
  thumb:  string;
}

@Injectable()
export class PriceService {
  private readonly logger  = new Logger(PriceService.name);
  private readonly baseUrl: string;
  private readonly apiKey?: string;

  constructor(
    private prisma: PrismaService,
    private cache:  PriceCacheService,
  ) {
    this.baseUrl = process.env.COINGECKO_API_URL || 'https://api.coingecko.com/api/v3';
    this.apiKey  = process.env.COINGECKO_API_KEY;
  }

  /**
   * Prix actuel d'un asset — Redis first, puis DB, puis API
   */
  async getPrice(coingeckoId: string): Promise<number> {
    // 1. Cache Redis
    const cached = await this.cache.getCurrentPrice(coingeckoId);
    if (cached !== null) return cached;

    // 2. Base de données
    const dbPrice = await this.prisma.currentPrice.findFirst({
      where: { asset: { coingeckoId } },
    });
    if (dbPrice) {
      const price = parseFloat(dbPrice.priceUsd.toString());
      await this.cache.setCurrentPrice(coingeckoId, price);
      return price;
    }

    // 3. Appel CoinGecko
    await this.refreshPrices([coingeckoId]);
    return (await this.cache.getCurrentPrice(coingeckoId)) ?? 0;
  }

  /**
   * Prix de plusieurs assets — Redis bulk first, puis API pour les manquants
   */
  async getBulkPrices(coingeckoIds: string[]): Promise<Record<string, number>> {
    if (coingeckoIds.length === 0) return {};

    const cached    = await this.cache.getBulkPrices(coingeckoIds);
    const missingIds = coingeckoIds.filter((id) => !(id in cached));

    if (missingIds.length > 0) {
      const fetched = await this.fetchFromCoinGecko(missingIds);
      Object.assign(cached, fetched);
    }

    return cached;
  }

  /**
   * Refresh des prix depuis CoinGecko — appelé par le scheduler
   * Met à jour Redis + CurrentPrice en base
   */
  async refreshPrices(coingeckoIds?: string[]): Promise<void> {
    let ids: string[];

    if (!coingeckoIds) {
      const assets = await this.prisma.asset.findMany({ select: { coingeckoId: true } });
      ids = assets.map((a: { coingeckoId: string }) => a.coingeckoId);
    } else {
      ids = coingeckoIds;
    }

    if (ids.length === 0) return;

    // CoinGecko limite à ~250 IDs par requête — on traite par batch
    const BATCH_SIZE = 200;
    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const batch = ids.slice(i, i + BATCH_SIZE);
      await this.fetchAndPersist(batch);
      // Pause pour respecter les rate limits CoinGecko (free tier : 10-30 req/min)
      if (i + BATCH_SIZE < ids.length) await this.sleep(2000);
    }
  }

  /**
   * Recherche un asset par nom/symbole via CoinGecko
   */
  async searchAssets(query: string): Promise<CoinGeckoSearchResult[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/search`, {
        params: { query },
        headers: this.getHeaders(),
        timeout: 10000,
      });
      return response.data.coins?.slice(0, 20) || [];
    } catch (error) {
      this.logger.error('CoinGecko search error', error);
      return [];
    }
  }

  /**
   * Récupère ou crée un Asset depuis CoinGecko par son ID
   */
  async getOrCreateAsset(coingeckoId: string) {
    const existing = await this.prisma.asset.findUnique({ where: { coingeckoId } });
    if (existing) return existing;

    try {
      const response = await axios.get(`${this.baseUrl}/coins/${coingeckoId}`, {
        params: { localization: false, tickers: false, community_data: false },
        headers: this.getHeaders(),
        timeout: 10000,
      });
      const coin = response.data;

      return this.prisma.asset.create({
        data: {
          coingeckoId,
          symbol:  coin.symbol.toUpperCase(),
          name:    coin.name,
          iconUrl: coin.image?.small,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to fetch asset ${coingeckoId}`, error);
      throw error;
    }
  }

  // ─── Private Helpers ──────────────────────────────────────

  private async fetchFromCoinGecko(ids: string[]): Promise<Record<string, number>> {
    try {
      const response = await axios.get<Record<string, CoinGeckoPrice>>(
        `${this.baseUrl}/simple/price`,
        {
          params: {
            ids:                    ids.join(','),
            vs_currencies:          'usd',
            include_24hr_change:    true,
            include_market_cap:     true,
            include_24hr_vol:       true,
          },
          headers: this.getHeaders(),
          timeout: 15000,
        },
      );

      const result: Record<string, number> = {};
      for (const [id, data] of Object.entries(response.data)) {
        result[id] = data.usd;
      }

      await this.cache.setBulkPrices(result);
      return result;
    } catch (error) {
      this.logger.error('CoinGecko API error', error);
      return {};
    }
  }

private async fetchAndPersist(ids: string[]): Promise<void> {
  try {
    const response = await axios.get<Record<string, CoinGeckoPrice>>(
      `${this.baseUrl}/simple/price`,
      {
        params: {
          ids:                 ids.join(','),
          vs_currencies:       'usd',
          include_24hr_change: true,
          include_market_cap:  true,
          include_24hr_vol:    true,
        },
        headers: this.getHeaders(),
        timeout: 15000,
      },
    );

    const cacheUpdates: Record<string, number> = {};

    for (const [coingeckoId, data] of Object.entries(response.data)) {
      // Ignore les entrées sans prix (ne devrait pas arriver mais défensif)
      if (!data || data.usd === undefined || data.usd === null) {
        this.logger.warn(`No price data for ${coingeckoId} — skipping`);
        continue;
      }

      cacheUpdates[coingeckoId] = data.usd;

      const asset = await this.prisma.asset.findUnique({ where: { coingeckoId } });
      if (!asset) continue;

      // Valeurs optionnelles — null si absentes
      const marketCap = data.usd_market_cap != null
        ? data.usd_market_cap.toString()
        : null;
      const volume24h = data.usd_24h_vol != null
        ? data.usd_24h_vol.toString()
        : null;
      const priceChange24h = data.usd_24h_change != null
        ? data.usd_24h_change.toString()
        : '0';

      await this.prisma.currentPrice.upsert({
        where:  { assetId: asset.id },
        create: {
          assetId: asset.id,
          priceUsd:       data.usd.toString(),
          priceChange24h,
          marketCap,
          volume24h,
        },
        update: {
          priceUsd:       data.usd.toString(),
          priceChange24h,
          marketCap,
          volume24h,
        },
      });
    }

    await this.cache.setBulkPrices(cacheUpdates);
    this.logger.log(`Refreshed prices for ${Object.keys(cacheUpdates).length}/${ids.length} assets`);
  } catch (error) {
    this.logger.error('Failed to fetch and persist prices', (error as Error).message);
    throw error;
  }
}

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.apiKey) {
      headers['x-cg-pro-api-key'] = this.apiKey;
    }
    return headers;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
