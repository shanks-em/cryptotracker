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
exports.CostBasisService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../config/prisma.service");
const decimal_js_1 = require("decimal.js");
let CostBasisService = class CostBasisService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async processBuy(portfolioId, assetId, quantity, priceUsd, feeUsd = 0) {
        const qty = new decimal_js_1.default(quantity);
        const price = new decimal_js_1.default(priceUsd);
        const fee = new decimal_js_1.default(feeUsd);
        const totalCost = qty.mul(price).plus(fee);
        const existing = await this.prisma.portfolioAsset.findUnique({
            where: { portfolioId_assetId: { portfolioId, assetId } },
        });
        if (!existing) {
            return this.prisma.portfolioAsset.create({
                data: {
                    portfolioId,
                    assetId,
                    quantity: qty.toFixed(18),
                    avgCostBasis: totalCost.div(qty).toFixed(8),
                    realizedPnl: '0',
                },
            });
        }
        const oldQty = new decimal_js_1.default(existing.quantity.toString());
        const oldAvg = new decimal_js_1.default(existing.avgCostBasis.toString());
        const newQty = oldQty.plus(qty);
        const newAvg = oldQty.mul(oldAvg).plus(totalCost).div(newQty);
        return this.prisma.portfolioAsset.update({
            where: { portfolioId_assetId: { portfolioId, assetId } },
            data: {
                quantity: newQty.toFixed(18),
                avgCostBasis: newAvg.toFixed(8),
            },
        });
    }
    async processSell(portfolioId, assetId, quantity, priceUsd, feeUsd = 0) {
        const qty = new decimal_js_1.default(quantity);
        const price = new decimal_js_1.default(priceUsd);
        const fee = new decimal_js_1.default(feeUsd);
        const existing = await this.prisma.portfolioAsset.findUnique({
            where: { portfolioId_assetId: { portfolioId, assetId } },
        });
        if (!existing) {
            throw new common_1.BadRequestException('Cannot sell an asset not held in this portfolio');
        }
        const oldQty = new decimal_js_1.default(existing.quantity.toString());
        if (qty.gt(oldQty)) {
            throw new common_1.BadRequestException(`Cannot sell ${quantity} — only ${oldQty.toFixed(8)} available`);
        }
        const avgCost = new decimal_js_1.default(existing.avgCostBasis.toString());
        const oldRealizedPnl = new decimal_js_1.default(existing.realizedPnl.toString());
        const pnlFromSale = price.minus(avgCost).mul(qty).minus(fee);
        const newRealizedPnl = oldRealizedPnl.plus(pnlFromSale);
        const newQty = oldQty.minus(qty);
        return this.prisma.portfolioAsset.update({
            where: { portfolioId_assetId: { portfolioId, assetId } },
            data: {
                quantity: newQty.toFixed(18),
                realizedPnl: newRealizedPnl.toFixed(8),
            },
        });
    }
    async processTransfer(portfolioId, assetId, quantity, isInbound) {
        const qty = new decimal_js_1.default(quantity);
        const existing = await this.prisma.portfolioAsset.findUnique({
            where: { portfolioId_assetId: { portfolioId, assetId } },
        });
        if (isInbound) {
            if (!existing) {
                return this.prisma.portfolioAsset.create({
                    data: {
                        portfolioId,
                        assetId,
                        quantity: qty.toFixed(18),
                        avgCostBasis: '0',
                        realizedPnl: '0',
                    },
                });
            }
            const newQty = new decimal_js_1.default(existing.quantity.toString()).plus(qty);
            return this.prisma.portfolioAsset.update({
                where: { portfolioId_assetId: { portfolioId, assetId } },
                data: { quantity: newQty.toFixed(18) },
            });
        }
        else {
            if (!existing) {
                throw new common_1.BadRequestException('Cannot transfer out an asset not held');
            }
            const newQty = new decimal_js_1.default(existing.quantity.toString()).minus(qty);
            if (newQty.isNegative()) {
                throw new common_1.BadRequestException('Insufficient balance for transfer out');
            }
            return this.prisma.portfolioAsset.update({
                where: { portfolioId_assetId: { portfolioId, assetId } },
                data: { quantity: newQty.toFixed(18) },
            });
        }
    }
};
exports.CostBasisService = CostBasisService;
exports.CostBasisService = CostBasisService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CostBasisService);
//# sourceMappingURL=cost-basis.service.js.map