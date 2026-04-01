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
var PriceScheduler_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceScheduler = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const price_service_1 = require("./price.service");
const prisma_service_1 = require("../../config/prisma.service");
let PriceScheduler = PriceScheduler_1 = class PriceScheduler {
    constructor(priceService, prisma) {
        this.priceService = priceService;
        this.prisma = prisma;
        this.logger = new common_1.Logger(PriceScheduler_1.name);
    }
    async refreshPrices() {
        this.logger.log('⏰ Refreshing all asset prices...');
        try {
            await this.priceService.refreshPrices();
            this.logger.log('✅ Prices refreshed successfully');
        }
        catch (error) {
            this.logger.error('❌ Failed to refresh prices', error);
        }
    }
    async snapshotPortfolios() {
        this.logger.log('📸 Creating portfolio snapshots...');
        try {
            const portfolios = await this.prisma.portfolio.findMany({
                where: { isArchived: false },
                include: {
                    assets: {
                        include: { asset: { include: { currentPrice: true } } },
                    },
                },
            });
            const now = new Date();
            for (const portfolio of portfolios) {
                let totalValue = 0;
                for (const pa of portfolio.assets) {
                    const price = parseFloat(pa.asset.currentPrice?.priceUsd?.toString() ?? '0');
                    const qty = parseFloat(pa.quantity.toString());
                    totalValue += price * qty;
                }
                await this.prisma.portfolioSnapshot.upsert({
                    where: {
                        portfolioId_snapshotDate: {
                            portfolioId: portfolio.id,
                            snapshotDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()),
                        },
                    },
                    create: {
                        portfolioId: portfolio.id,
                        totalValueUsd: totalValue.toString(),
                        snapshotDate: now,
                    },
                    update: {
                        totalValueUsd: totalValue.toString(),
                    },
                });
            }
            this.logger.log(`✅ Snapshots created for ${portfolios.length} portfolios`);
        }
        catch (error) {
            this.logger.error('❌ Failed to create snapshots', error);
        }
    }
};
exports.PriceScheduler = PriceScheduler;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PriceScheduler.prototype, "refreshPrices", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PriceScheduler.prototype, "snapshotPortfolios", null);
exports.PriceScheduler = PriceScheduler = PriceScheduler_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [price_service_1.PriceService,
        prisma_service_1.PrismaService])
], PriceScheduler);
//# sourceMappingURL=price.scheduler.js.map