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
exports.PortfolioService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../config/prisma.service");
const crypto_util_1 = require("../../common/utils/crypto.util");
const exchanges_service_1 = require("../exchanges/exchanges.service");
let PortfolioService = class PortfolioService {
    constructor(prisma, exchangesService) {
        this.prisma = prisma;
        this.exchangesService = exchangesService;
    }
    async findAllByUser(userId) {
        return this.prisma.portfolio.findMany({
            where: { userId, isArchived: false },
            include: {
                exchangeConnection: {
                    select: { exchange: true, isActive: true, lastSyncAt: true, syncError: true },
                },
                walletConnection: {
                    select: { address: true, network: true, isActive: true },
                },
                _count: { select: { assets: true, transactions: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
    }
    async findOne(id, userId) {
        const portfolio = await this.prisma.portfolio.findUnique({
            where: { id },
            include: {
                assets: {
                    include: { asset: { include: { currentPrice: true } } },
                },
                exchangeConnection: {
                    select: { exchange: true, isActive: true, lastSyncAt: true },
                },
                walletConnection: {
                    select: { address: true, network: true, isActive: true },
                },
            },
        });
        if (!portfolio)
            throw new common_1.NotFoundException('Portfolio not found');
        if (portfolio.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        return portfolio;
    }
    async create(userId, dto) {
        return this.prisma.portfolio.create({
            data: {
                userId,
                name: dto.name,
                type: dto.type,
                description: dto.description,
                color: dto.color || '#3B82F6',
            },
        });
    }
    async update(id, userId, data) {
        await this.verifyOwnership(id, userId);
        return this.prisma.portfolio.update({ where: { id }, data });
    }
    async delete(id, userId) {
        await this.verifyOwnership(id, userId);
        await this.prisma.portfolio.delete({ where: { id } });
        return { success: true };
    }
    async addExchange(portfolioId, userId, dto) {
        await this.verifyOwnership(portfolioId, userId);
        const isValid = await this.exchangesService.validateCredentials(dto.exchange, dto.apiKey, dto.apiSecret, dto.passphrase);
        if (!isValid) {
            throw new common_1.BadRequestException('Invalid exchange credentials. Please check your API key and secret.');
        }
        const { encrypted: apiKeyEncrypted, iv } = (0, crypto_util_1.encrypt)(dto.apiKey);
        const { encrypted: apiSecretEncrypted } = (0, crypto_util_1.encrypt)(dto.apiSecret);
        const passphraseEncrypted = dto.passphrase
            ? (0, crypto_util_1.encrypt)(dto.passphrase).encrypted
            : null;
        return this.prisma.exchangeConnection.upsert({
            where: { portfolioId },
            create: {
                portfolioId,
                exchange: dto.exchange,
                apiKeyEncrypted,
                apiSecretEncrypted,
                iv,
                passphraseEncrypted: passphraseEncrypted ?? undefined,
            },
            update: {
                exchange: dto.exchange,
                apiKeyEncrypted,
                apiSecretEncrypted,
                iv,
                passphraseEncrypted: passphraseEncrypted ?? undefined,
                isActive: true,
                syncError: null,
            },
        });
    }
    async addWallet(portfolioId, userId, dto) {
        await this.verifyOwnership(portfolioId, userId);
        return this.prisma.walletConnection.upsert({
            where: { portfolioId },
            create: {
                portfolioId,
                network: dto.network,
                address: dto.address,
                label: dto.label,
            },
            update: {
                network: dto.network,
                address: dto.address,
                label: dto.label,
            },
        });
    }
    async syncPortfolio(portfolioId, userId) {
        const portfolio = await this.verifyOwnership(portfolioId, userId);
        if (portfolio.type !== 'EXCHANGE' || !portfolio.exchangeConnection) {
            throw new common_1.BadRequestException('Only EXCHANGE portfolios can be synced');
        }
        await this.exchangesService.syncPortfolio(portfolioId);
        return { success: true, message: 'Sync triggered successfully' };
    }
    async verifyOwnership(id, userId) {
        const portfolio = await this.prisma.portfolio.findUnique({
            where: { id },
            include: { exchangeConnection: true },
        });
        if (!portfolio)
            throw new common_1.NotFoundException('Portfolio not found');
        if (portfolio.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        return portfolio;
    }
};
exports.PortfolioService = PortfolioService;
exports.PortfolioService = PortfolioService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        exchanges_service_1.ExchangesService])
], PortfolioService);
//# sourceMappingURL=portfolio.service.js.map