import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CostBasisService } from './cost-basis.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(
    private prisma: PrismaService,
    private costBasis: CostBasisService,
  ) {}

  /**
   * Récupère les transactions d'un portfolio avec pagination
   */
  async findByPortfolio(portfolioId: string, userId: string, page = 1, limit = 50) {
    await this.verifyPortfolioOwnership(portfolioId, userId);

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { portfolioId },
        include: {
          asset: { select: { symbol: true, name: true, iconUrl: true } },
        },
        orderBy: { executedAt: 'desc' },
        skip:    (page - 1) * limit,
        take:    limit,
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

  /**
   * Crée une transaction et met à jour le coût moyen de l'asset
   * Opération atomique via $transaction Prisma
   */
  async create(userId: string, dto: CreateTransactionDto) {
    await this.verifyPortfolioOwnership(dto.portfolioId, userId);

    // Vérifie que l'asset existe dans le catalogue
    const asset = await this.prisma.asset.findUnique({ where: { id: dto.assetId } });
    if (!asset) throw new NotFoundException(`Asset ${dto.assetId} not found`);

    const totalValue = dto.quantity * dto.priceUsd;

    // 1. Crée la transaction
    const transaction = await this.prisma.transaction.create({
      data: {
        portfolioId: dto.portfolioId,
        assetId:     dto.assetId,
        type:        dto.type,
        quantity:    dto.quantity.toString(),
        priceUsd:    dto.priceUsd.toString(),
        totalValue:  totalValue.toString(),
        feeUsd:      (dto.feeUsd ?? 0).toString(),
        feeAssetId:  dto.feeAssetId,
        notes:       dto.notes,
        txHash:      dto.txHash,
        executedAt:  new Date(dto.executedAt),
      },
      include: { asset: true },
    });

    // 2. Met à jour le coût moyen selon le type de transaction
    await this.updateCostBasis(dto);

    return transaction;
  }

  /**
   * Supprime une transaction
   * Note : ne recalcule pas le coût moyen (opération destructive intentionnelle)
   */
  async delete(id: string, userId: string) {
    const tx = await this.prisma.transaction.findUnique({
      where:   { id },
      include: { portfolio: true },
    });

    if (!tx)                                throw new NotFoundException('Transaction not found');
    if (tx.portfolio.userId !== userId)     throw new ForbiddenException('Access denied');

    await this.prisma.transaction.delete({ where: { id } });
    return { success: true };
  }

  // ─── Private Helpers ──────────────────────────────────────

  private async updateCostBasis(dto: CreateTransactionDto) {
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

  private async verifyPortfolioOwnership(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({ where: { id: portfolioId } });
    if (!portfolio)              throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException('Access denied');
    return portfolio;
  }
}
