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
var ExchangesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExchangesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../config/prisma.service");
const crypto_util_1 = require("../../common/utils/crypto.util");
const binance_adapter_1 = require("./adapters/binance.adapter");
const kucoin_adapter_1 = require("./adapters/kucoin.adapter");
let ExchangesService = ExchangesService_1 = class ExchangesService {
    constructor(prisma, binanceAdapter, kucoinAdapter) {
        this.prisma = prisma;
        this.binanceAdapter = binanceAdapter;
        this.kucoinAdapter = kucoinAdapter;
        this.logger = new common_1.Logger(ExchangesService_1.name);
        this.adapters = new Map();
        this.adapters.set('BINANCE', binanceAdapter);
        this.adapters.set('KUCOIN', kucoinAdapter);
    }
    async validateCredentials(exchange, apiKey, apiSecret, passphrase) {
        const adapter = this.adapters.get(exchange);
        if (!adapter)
            throw new common_1.BadRequestException(`Exchange ${exchange} not supported`);
        return adapter.validateCredentials(apiKey, apiSecret, passphrase);
    }
    async syncPortfolio(portfolioId) {
        const connection = await this.prisma.exchangeConnection.findUnique({
            where: { portfolioId },
        });
        if (!connection || !connection.isActive) {
            throw new common_1.BadRequestException('No active exchange connection found');
        }
        const adapter = this.adapters.get(connection.exchange);
        if (!adapter) {
            throw new common_1.BadRequestException(`Adapter for ${connection.exchange} not found`);
        }
        try {
            const apiKey = (0, crypto_util_1.decrypt)(connection.apiKeyEncrypted, connection.iv);
            const apiSecret = (0, crypto_util_1.decrypt)(connection.apiSecretEncrypted, connection.iv);
            const passphrase = connection.passphraseEncrypted
                ? (0, crypto_util_1.decrypt)(connection.passphraseEncrypted, connection.iv)
                : undefined;
            const balances = await adapter.fetchBalances(apiKey, apiSecret, passphrase);
            for (const balance of balances) {
                const asset = await this.prisma.asset.findFirst({
                    where: { symbol: balance.asset },
                });
                if (!asset) {
                    this.logger.warn(`Asset ${balance.asset} not found in catalog — skipping`);
                    continue;
                }
                await this.prisma.portfolioAsset.upsert({
                    where: { portfolioId_assetId: { portfolioId, assetId: asset.id } },
                    create: {
                        portfolioId,
                        assetId: asset.id,
                        quantity: balance.total.toString(),
                        avgCostBasis: '0',
                    },
                    update: {
                        quantity: balance.total.toString(),
                    },
                });
            }
            await this.prisma.exchangeConnection.update({
                where: { portfolioId },
                data: { lastSyncAt: new Date(), syncError: null },
            });
            this.logger.log(`✅ Synced ${connection.exchange} for portfolio ${portfolioId}`);
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`❌ Sync failed for portfolio ${portfolioId}: ${errorMessage}`);
            await this.prisma.exchangeConnection.update({
                where: { portfolioId },
                data: { syncError: errorMessage },
            });
            throw error;
        }
    }
};
exports.ExchangesService = ExchangesService;
exports.ExchangesService = ExchangesService = ExchangesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        binance_adapter_1.BinanceAdapter,
        kucoin_adapter_1.KuCoinAdapter])
], ExchangesService);
//# sourceMappingURL=exchanges.service.js.map