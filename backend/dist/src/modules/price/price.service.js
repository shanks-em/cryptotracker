"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PriceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("axios");
const prisma_service_1 = require("../../config/prisma.service");
const price_cache_service_1 = require("./price.cache.service");
let PriceService = PriceService_1 = class PriceService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(PriceService_1.name);
        this.baseUrl = process.env.COINGECKO_API_URL || 'https://api.coingecko.com/api/v3';
        this.apiKey = process.env.COINGECKO_API_KEY;
    }
    async getPrice(coingeckoId) {
        const cached = await this.cache.getCurrentPrice(coingeckoId);
        if (cached !== null)
            return cached;
        const dbPrice = await this.prisma.currentPrice.findFirst({
            where: { asset: { coingeckoId } },
        });
        if (dbPrice) {
            const price = parseFloat(dbPrice.priceUsd.toString());
            await this.cache.setCurrentPrice(coingeckoId, price);
            return price;
        }
        await this.refreshPrices([coingeckoId]);
        return (await this.cache.getCurrentPrice(coingeckoId)) ?? 0;
    }
    async getBulkPrices(coingeckoIds) {
        if (coingeckoIds.length === 0)
            return {};
        const cached = await this.cache.getBulkPrices(coingeckoIds);
        const missingIds = coingeckoIds.filter((id) => !(id in cached));
        if (missingIds.length > 0) {
            const fetched = await this.fetchFromCoinGecko(missingIds);
            Object.assign(cached, fetched);
        }
        return cached;
    }
    async refreshPrices(coingeckoIds) {
        let ids;
        if (!coingeckoIds) {
            const assets = await this.prisma.asset.findMany({ select: { coingeckoId: true } });
            ids = assets.map((a) => a.coingeckoId);
        }
        else {
            ids = coingeckoIds;
        }
        if (ids.length === 0)
            return;
        const BATCH_SIZE = 200;
        for (let i = 0; i < ids.length; i += BATCH_SIZE) {
            const batch = ids.slice(i, i + BATCH_SIZE);
            await this.fetchAndPersist(batch);
            if (i + BATCH_SIZE < ids.length)
                await this.sleep(2000);
        }
    }
    async searchAssets(query) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/search`, {
                params: { query },
                headers: this.getHeaders(),
                timeout: 10000,
            });
            return response.data.coins?.slice(0, 20) || [];
        }
        catch (error) {
            this.logger.error('CoinGecko search error', error);
            return [];
        }
    }
    async getOrCreateAsset(coingeckoId) {
        const existing = await this.prisma.asset.findUnique({ where: { coingeckoId } });
        if (existing)
            return existing;
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/coins/${coingeckoId}`, {
                params: { localization: false, tickers: false, community_data: false },
                headers: this.getHeaders(),
                timeout: 10000,
            });
            const coin = response.data;
            return this.prisma.asset.create({
                data: {
                    coingeckoId,
                    symbol: coin.symbol.toUpperCase(),
                    name: coin.name,
                    iconUrl: coin.image?.small,
                },
            });
        }
        catch (error) {
            this.logger.error(`Failed to fetch asset ${coingeckoId}`, error);
            throw error;
        }
    }
    async fetchFromCoinGecko(ids) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/simple/price`, {
                params: {
                    ids: ids.join(','),
                    vs_currencies: 'usd',
                    include_24hr_change: true,
                    include_market_cap: true,
                    include_24hr_vol: true,
                },
                headers: this.getHeaders(),
                timeout: 15000,
            });
            const result = {};
            for (const [id, data] of Object.entries(response.data)) {
                result[id] = data.usd;
            }
            await this.cache.setBulkPrices(result);
            return result;
        }
        catch (error) {
            this.logger.error('CoinGecko API error', error);
            return {};
        }
    }
    async fetchAndPersist(ids) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/simple/price`, {
                params: {
                    ids: ids.join(','),
                    vs_currencies: 'usd',
                    include_24hr_change: true,
                    include_market_cap: true,
                    include_24hr_vol: true,
                },
                headers: this.getHeaders(),
                timeout: 15000,
            });
            const cacheUpdates = {};
            for (const [coingeckoId, data] of Object.entries(response.data)) {
                if (!data || data.usd === undefined || data.usd === null) {
                    this.logger.warn(`No price data for ${coingeckoId} — skipping`);
                    continue;
                }
                cacheUpdates[coingeckoId] = data.usd;
                const asset = await this.prisma.asset.findUnique({ where: { coingeckoId } });
                if (!asset)
                    continue;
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
                    where: { assetId: asset.id },
                    create: {
                        assetId: asset.id,
                        priceUsd: data.usd.toString(),
                        priceChange24h,
                        marketCap,
                        volume24h,
                    },
                    update: {
                        priceUsd: data.usd.toString(),
                        priceChange24h,
                        marketCap,
                        volume24h,
                    },
                });
            }
            await this.cache.setBulkPrices(cacheUpdates);
            this.logger.log(`Refreshed prices for ${Object.keys(cacheUpdates).length}/${ids.length} assets`);
        }
        catch (error) {
            this.logger.error('Failed to fetch and persist prices', error.message);
            throw error;
        }
    }
    getHeaders() {
        const headers = {};
        if (this.apiKey) {
            headers['x-cg-pro-api-key'] = this.apiKey;
        }
        return headers;
    }
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
};
exports.PriceService = PriceService;
exports.PriceService = PriceService = PriceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        price_cache_service_1.PriceCacheService])
], PriceService);
//# sourceMappingURL=price.service.js.map