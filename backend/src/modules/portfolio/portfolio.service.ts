import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { AddExchangeDto } from './dto/add-exchange.dto';
import { AddWalletDto } from './dto/add-wallet.dto';
import { encrypt } from '../../common/utils/crypto.util';
import { ExchangesService } from '../exchanges/exchanges.service';

@Injectable()
export class PortfolioService {
  constructor(
    private prisma: PrismaService,
    private exchangesService: ExchangesService,
  ) {}

  // ─── CRUD Portfolios ──────────────────────────────────────

  async findAllByUser(userId: string) {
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

  async findOne(id: string, userId: string) {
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

    if (!portfolio)      throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException('Access denied');

    return portfolio;
  }

  async create(userId: string, dto: CreatePortfolioDto) {
    return this.prisma.portfolio.create({
      data: {
        userId,
        name:        dto.name,
        type:        dto.type,
        description: dto.description,
        color:       dto.color || '#3B82F6',
      },
    });
  }

  async update(id: string, userId: string, data: Partial<CreatePortfolioDto>) {
    await this.verifyOwnership(id, userId);
    return this.prisma.portfolio.update({ where: { id }, data });
  }

  async delete(id: string, userId: string) {
    await this.verifyOwnership(id, userId);
    // Cascade supprime assets, transactions, connections
    await this.prisma.portfolio.delete({ where: { id } });
    return { success: true };
  }

  // ─── Exchange Connection ───────────────────────────────────

  /**
   * Connecte un exchange au portfolio
   * Les clés API sont chiffrées AES-256-GCM avant stockage
   */
  async addExchange(portfolioId: string, userId: string, dto: AddExchangeDto) {
    await this.verifyOwnership(portfolioId, userId);

    // Vérifie les credentials avant de les stocker
    const isValid = await this.exchangesService.validateCredentials(
      dto.exchange,
      dto.apiKey,
      dto.apiSecret,
      dto.passphrase,
    );

    if (!isValid) {
      throw new BadRequestException('Invalid exchange credentials. Please check your API key and secret.');
    }

    // Chiffrement AES-256-GCM des clés
    const { encrypted: apiKeyEncrypted,    iv } = encrypt(dto.apiKey);
    const { encrypted: apiSecretEncrypted     } = encrypt(dto.apiSecret);
    const passphraseEncrypted = dto.passphrase
      ? encrypt(dto.passphrase).encrypted
      : null;

    return this.prisma.exchangeConnection.upsert({
      where: { portfolioId },
      create: {
        portfolioId,
        exchange:            dto.exchange,
        apiKeyEncrypted,
        apiSecretEncrypted,
        iv,
        passphraseEncrypted: passphraseEncrypted ?? undefined,
      },
      update: {
        exchange:            dto.exchange,
        apiKeyEncrypted,
        apiSecretEncrypted,
        iv,
        passphraseEncrypted: passphraseEncrypted ?? undefined,
        isActive:            true,
        syncError:           null,
      },
    });
  }

  // ─── Wallet Connection ─────────────────────────────────────

  async addWallet(portfolioId: string, userId: string, dto: AddWalletDto) {
    await this.verifyOwnership(portfolioId, userId);

    return this.prisma.walletConnection.upsert({
      where: { portfolioId },
      create: {
        portfolioId,
        network: dto.network,
        address: dto.address,
        label:   dto.label,
      },
      update: {
        network: dto.network,
        address: dto.address,
        label:   dto.label,
      },
    });
  }

  // ─── Sync ─────────────────────────────────────────────────

  /**
   * Déclenche une synchronisation manuelle du portfolio
   * (pour les portfolios de type EXCHANGE)
   */
  async syncPortfolio(portfolioId: string, userId: string) {
    const portfolio = await this.verifyOwnership(portfolioId, userId);

    if (portfolio.type !== 'EXCHANGE' || !portfolio.exchangeConnection) {
      throw new BadRequestException('Only EXCHANGE portfolios can be synced');
    }

    await this.exchangesService.syncPortfolio(portfolioId);
    return { success: true, message: 'Sync triggered successfully' };
  }

  // ─── Private Helper ───────────────────────────────────────

  private async verifyOwnership(id: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id },
      include: { exchangeConnection: true },
    });
    if (!portfolio)              throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException('Access denied');
    return portfolio;
  }
}
