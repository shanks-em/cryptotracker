import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { decrypt } from '../../common/utils/crypto.util';
import { BinanceAdapter } from './adapters/binance.adapter';
import { KuCoinAdapter } from './adapters/kucoin.adapter';
import { IExchangeAdapter } from './adapters/exchange.adapter';
import { ExchangeName } from '@prisma/client';

@Injectable()
export class ExchangesService {
  private readonly logger   = new Logger(ExchangesService.name);
  private readonly adapters = new Map<ExchangeName, IExchangeAdapter>();

  constructor(
    private prisma:          PrismaService,
    private binanceAdapter:  BinanceAdapter,
    private kucoinAdapter:   KuCoinAdapter,
  ) {
    // Enregistrement des adapters disponibles
    this.adapters.set('BINANCE', binanceAdapter);
    this.adapters.set('KUCOIN',  kucoinAdapter);
  }

  /**
   * Valide les credentials d'un exchange avant de les stocker
   */
  async validateCredentials(
    exchange:    ExchangeName,
    apiKey:      string,
    apiSecret:   string,
    passphrase?: string,
  ): Promise<boolean> {
    const adapter = this.adapters.get(exchange);
    if (!adapter) throw new BadRequestException(`Exchange ${exchange} not supported`);
    return adapter.validateCredentials(apiKey, apiSecret, passphrase);
  }

  /**
   * Synchronise les balances d'un portfolio avec son exchange connecté
   * Déchiffre les clés API, fetch les balances, met à jour les PortfolioAssets
   */
  async syncPortfolio(portfolioId: string): Promise<void> {
    const connection = await this.prisma.exchangeConnection.findUnique({
      where: { portfolioId },
    });

    if (!connection || !connection.isActive) {
      throw new BadRequestException('No active exchange connection found');
    }

    const adapter = this.adapters.get(connection.exchange);
    if (!adapter) {
      throw new BadRequestException(`Adapter for ${connection.exchange} not found`);
    }

    try {
      // Déchiffrement des clés (opération sensible — clés en mémoire seulement)
      const apiKey    = decrypt(connection.apiKeyEncrypted,    connection.iv);
      const apiSecret = decrypt(connection.apiSecretEncrypted, connection.iv);
      const passphrase = connection.passphraseEncrypted
        ? decrypt(connection.passphraseEncrypted, connection.iv)
        : undefined;

      // Récupération des balances
      const balances = await adapter.fetchBalances(apiKey, apiSecret, passphrase);

      // Mise à jour des PortfolioAssets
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
            assetId:      asset.id,
            quantity:     balance.total.toString(),
            avgCostBasis: '0',
          },
          update: {
            quantity: balance.total.toString(),
          },
        });
      }

      // Mise à jour de la date de sync
      await this.prisma.exchangeConnection.update({
        where: { portfolioId },
        data:  { lastSyncAt: new Date(), syncError: null },
      });

      this.logger.log(`✅ Synced ${connection.exchange} for portfolio ${portfolioId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`❌ Sync failed for portfolio ${portfolioId}: ${errorMessage}`);

      // Stocke l'erreur en base pour debug
      await this.prisma.exchangeConnection.update({
        where: { portfolioId },
        data:  { syncError: errorMessage },
      });

      throw error;
    }
  }
}
