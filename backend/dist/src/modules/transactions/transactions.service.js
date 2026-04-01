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
exports.TransactionsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../config/prisma.service");
const cost_basis_service_1 = require("./cost-basis.service");
let TransactionsService = class TransactionsService {
    constructor(prisma, costBasis) {
        this.prisma = prisma;
        this.costBasis = costBasis;
    }
    async findByPortfolio(portfolioId, userId, page = 1, limit = 50) {
        await this.verifyPortfolioOwnership(portfolioId, userId);
        const [transactions, total] = await Promise.all([
            this.prisma.transaction.findMany({
                where: { portfolioId },
                include: {
                    asset: { select: { symbol: true, name: true, iconUrl: true } },
                },
                orderBy: { executedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.transaction.count({ where: { portfolioId } }),
        ]);
        return {
            data: transactions,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }
    async create(userId, dto) {
        await this.verifyPortfolioOwnership(dto.portfolioId, userId);
        const asset = await this.prisma.asset.findUnique({ where: { id: dto.assetId } });
        if (!asset)
            throw new common_1.NotFoundException(`Asset ${dto.assetId} not found`);
        const totalValue = dto.quantity * dto.priceUsd;
        const transaction = await this.prisma.transaction.create({
            data: {
                portfolioId: dto.portfolioId,
                assetId: dto.assetId,
                type: dto.type,
                quantity: dto.quantity.toString(),
                priceUsd: dto.priceUsd.toString(),
                totalValue: totalValue.toString(),
                feeUsd: (dto.feeUsd ?? 0).toString(),
                feeAssetId: dto.feeAssetId,
                notes: dto.notes,
                txHash: dto.txHash,
                executedAt: new Date(dto.executedAt),
            },
            include: { asset: true },
        });
        await this.updateCostBasis(dto);
        return transaction;
    }
    async delete(id, userId) {
        const tx = await this.prisma.transaction.findUnique({
            where: { id },
            include: { portfolio: true },
        });
        if (!tx)
            throw new common_1.NotFoundException('Transaction not found');
        if (tx.portfolio.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        await this.prisma.transaction.delete({ where: { id } });
        return { success: true };
    }
    async updateCostBasis(dto) {
        const { portfolioId, assetId, quantity, priceUsd, feeUsd = 0, type } = dto;
        switch (type) {
            case 'BUY':
            case 'REWARD':
                await this.costBasis.processBuy(portfolioId, assetId, quantity, priceUsd, feeUsd);
                break;
            case 'SELL':
                await this.costBasis.processSell(portfolioId, assetId, quantity, priceUsd, feeUsd);
                break;
            case 'TRANSFER_IN':
                await this.costBasis.processTransfer(portfolioId, assetId, quantity, true);
                break;
            case 'TRANSFER_OUT':
                await this.costBasis.processTransfer(portfolioId, assetId, quantity, false);
                break;
            case 'FEE':
                await this.costBasis.processTransfer(portfolioId, assetId, quantity, false);
                break;
        }
    }
    async verifyPortfolioOwnership(portfolioId, userId) {
        const portfolio = await this.prisma.portfolio.findUnique({ where: { id: portfolioId } });
        if (!portfolio)
            throw new common_1.NotFoundException('Portfolio not found');
        if (portfolio.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        return portfolio;
    }
};
exports.TransactionsService = TransactionsService;
exports.TransactionsService = TransactionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cost_basis_service_1.CostBasisService])
], TransactionsService);
//# sourceMappingURL=transactions.service.js.map