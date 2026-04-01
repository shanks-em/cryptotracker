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
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../config/prisma.service");
const price_service_1 = require("../price/price.service");
const decimal_js_1 = require("decimal.js");
function safe(n) {
    return isFinite(n) && !isNaN(n) ? n : 0;
}
let AnalyticsService = class AnalyticsService {
    constructor(prisma, price) {
        this.prisma = prisma;
        this.price = price;
    }
    async getPortfolioAnalytics(portfolioId, userId) {
        const portfolio = await this.prisma.portfolio.findUnique({
            where: { id: portfolioId },
            include: {
                assets: {
                    include: {
                        asset: { include: { currentPrice: true } },
                    },
                },
            },
        });
        if (!portfolio)
            throw new common_1.NotFoundException('Portfolio not found');
        if (portfolio.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        const coingeckoIds = portfolio.assets.map((pa) => pa.asset.coingeckoId);
        const prices = await this.price.getBulkPrices(coingeckoIds);
        let totalValue = new decimal_js_1.default(0);
        const intermediate = portfolio.assets.map((pa) => {
            const currentPrice = prices[pa.asset.coingeckoId] ?? 0;
            const qty = new decimal_js_1.default(pa.quantity.toString());
            const currentValue = qty.mul(currentPrice);
            totalValue = totalValue.plus(currentValue);
            return { pa, currentPrice, currentValue };
        });
        let totalCostBasis = new decimal_js_1.default(0);
        let totalRealizedPnl = new decimal_js_1.default(0);
        const assets = intermediate.map(({ pa, currentPrice, currentValue }) => {
            const qty = new decimal_js_1.default(pa.quantity.toString());
            const avgCost = new decimal_js_1.default(pa.avgCostBasis.toString());
            const realizedPnl = new decimal_js_1.default(pa.realizedPnl.toString());
            const costBasis = qty.mul(avgCost);
            const effectiveCostBasis = costBasis.isZero() ? currentValue : costBasis;
            const unrealizedPnl = costBasis.isZero()
                ? new decimal_js_1.default(0)
                : currentValue.minus(costBasis);
            const unrealizedPnlPct = effectiveCostBasis.gt(0)
                ? unrealizedPnl.div(effectiveCostBasis).mul(100)
                : new decimal_js_1.default(0);
            totalCostBasis = totalCostBasis.plus(effectiveCostBasis);
            totalRealizedPnl = totalRealizedPnl.plus(realizedPnl);
            const allocation = totalValue.gt(0)
                ? currentValue.div(totalValue).mul(100).toNumber()
                : 0;
            return {
                assetId: pa.assetId,
                symbol: pa.asset.symbol,
                name: pa.asset.name,
                iconUrl: pa.asset.iconUrl,
                quantity: safe(parseFloat(qty.toFixed(8))),
                avgCostBasis: safe(parseFloat(avgCost.toFixed(8))),
                currentPrice: safe(currentPrice),
                currentValue: safe(parseFloat(currentValue.toFixed(2))),
                costBasisTotal: safe(parseFloat(effectiveCostBasis.toFixed(2))),
                unrealizedPnl: safe(parseFloat(unrealizedPnl.toFixed(2))),
                unrealizedPnlPercent: safe(parseFloat(unrealizedPnlPct.toFixed(2))),
                realizedPnl: safe(parseFloat(realizedPnl.toFixed(2))),
                totalPnl: safe(parseFloat(unrealizedPnl.plus(realizedPnl).toFixed(2))),
                allocation: safe(parseFloat(allocation.toFixed(2))),
            };
        });
        const totalUnrealizedPnl = totalValue.minus(totalCostBasis);
        const totalPnl = totalUnrealizedPnl.plus(totalRealizedPnl);
        const totalRoi = totalCostBasis.gt(0)
            ? totalPnl.div(totalCostBasis).mul(100).toNumber()
            : 0;
        const performanceHistory = await this.getPerformanceHistory(portfolioId, 30);
        return {
            portfolioId,
            name: portfolio.name,
            totalValue: safe(parseFloat(totalValue.toFixed(2))),
            totalCostBasis: safe(parseFloat(totalCostBasis.toFixed(2))),
            totalUnrealizedPnl: safe(parseFloat(totalUnrealizedPnl.toFixed(2))),
            totalRealizedPnl: safe(parseFloat(totalRealizedPnl.toFixed(2))),
            totalPnl: safe(parseFloat(totalPnl.toFixed(2))),
            totalRoi: safe(parseFloat(totalRoi.toFixed(2))),
            assets: assets.sort((a, b) => b.currentValue - a.currentValue),
            performanceHistory,
        };
    }
    async getGlobalAnalytics(userId) {
        const portfolios = await this.prisma.portfolio.findMany({
            where: { userId, isArchived: false },
            select: { id: true },
        });
        const analyticsResults = await Promise.all(portfolios.map((p) => this.getPortfolioAnalytics(p.id, userId)));
        const totals = analyticsResults.reduce((acc, p) => ({
            totalValue: acc.totalValue + p.totalValue,
            totalCostBasis: acc.totalCostBasis + p.totalCostBasis,
            totalUnrealizedPnl: acc.totalUnrealizedPnl + p.totalUnrealizedPnl,
            totalRealizedPnl: acc.totalRealizedPnl + p.totalRealizedPnl,
            totalPnl: acc.totalPnl + p.totalPnl,
        }), {
            totalValue: 0,
            totalCostBasis: 0,
            totalUnrealizedPnl: 0,
            totalRealizedPnl: 0,
            totalPnl: 0,
        });
        const totalRoi = totals.totalCostBasis > 0
            ? (totals.totalPnl / totals.totalCostBasis) * 100
            : 0;
        return {
            ...totals,
            totalRoi: safe(parseFloat(totalRoi.toFixed(2))),
            portfolios: analyticsResults,
        };
    }
    async getPerformanceHistory(portfolioId, days) {
        const since = new Date();
        since.setDate(since.getDate() - days);
        const snapshots = await this.prisma.portfolioSnapshot.findMany({
            where: { portfolioId, snapshotDate: { gte: since } },
            orderBy: { snapshotDate: 'asc' },
        });
        return snapshots.map((s) => ({
            date: s.snapshotDate,
            value: safe(parseFloat(s.totalValueUsd.toString())),
        }));
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        price_service_1.PriceService])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map