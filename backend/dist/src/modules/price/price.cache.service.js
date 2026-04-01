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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceCacheService = void 0;
const common_1 = require("@nestjs/common");
const redis_service_1 = require("../../config/redis.service");
const TTL_SECONDS = 5 * 60;
const PRICE_PREFIX = 'price:current:';
let PriceCacheService = class PriceCacheService {
    constructor(redis) {
        this.redis = redis;
    }
    async getCurrentPrice(coingeckoId) {
        const value = await this.redis.get(`${PRICE_PREFIX}${coingeckoId}`);
        return value !== null ? parseFloat(value) : null;
    }
    async setCurrentPrice(coingeckoId, price) {
        await this.redis.set(`${PRICE_PREFIX}${coingeckoId}`, price.toString(), TTL_SECONDS);
    }
    async getBulkPrices(coingeckoIds) {
        if (coingeckoIds.length === 0)
            return {};
        const keys = coingeckoIds.map((id) => `${PRICE_PREFIX}${id}`);
        const values = await this.redis.mget(keys);
        return coingeckoIds.reduce((acc, id, index) => {
            const val = values[index];
            if (val !== null)
                acc[id] = parseFloat(val);
            return acc;
        }, {});
    }
    async setBulkPrices(prices) {
        const pairs = {};
        for (const [id, price] of Object.entries(prices)) {
            pairs[`${PRICE_PREFIX}${id}`] = price.toString();
        }
        await this.redis.mset(pairs, TTL_SECONDS);
    }
};
exports.PriceCacheService = PriceCacheService;
exports.PriceCacheService = PriceCacheService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [redis_service_1.RedisService])
], PriceCacheService);
//# sourceMappingURL=price.cache.service.js.map