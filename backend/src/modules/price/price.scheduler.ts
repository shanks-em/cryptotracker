import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PriceService } from './price.service';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class PriceScheduler {
  private readonly logger = new Logger(PriceScheduler.name);

  constructor(
    private priceService: PriceService,
    private prisma:        PrismaService,
  ) {}

  /**
   * Refresh les prix toutes les 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async refreshPrices() {
    this.logger.log('⏰ Refreshing all asset prices...');
    try {
      await this.priceService.refreshPrices();
      this.logger.log('✅ Prices refreshed successfully');
    } catch (error) {
      this.logger.error('❌ Failed to refresh prices', error);
    }
  }

  /**
   * Crée un snapshot de chaque portfolio toutes les heures
   * Utilisé pour les graphiques de performance
   */
  @Cron(CronExpression.EVERY_HOUR)
  async snapshotPortfolios() {
    this.logger.log('📸 Creating portfolio snapshots...');
    try {
      const portfolios = await this.prisma.portfolio.findMany({
        where:   { isArchived: false },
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
          const price   = parseFloat(pa.asset.currentPrice?.priceUsd?.toString() ?? '0');
          const qty     = parseFloat(pa.quantity.toString());
          totalValue   += price * qty;
        }

        await this.prisma.portfolioSnapshot.upsert({
          where: {
            portfolioId_snapshotDate: {
              portfolioId:  portfolio.id,
              snapshotDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()),
            },
          },
          create: {
            portfolioId:  portfolio.id,
            totalValueUsd: totalValue.toString(),
            snapshotDate:  now,
          },
          update: {
            totalValueUsd: totalValue.toString(),
          },
        });
      }

      this.logger.log(`✅ Snapshots created for ${portfolios.length} portfolios`);
    } catch (error) {
      this.logger.error('❌ Failed to create snapshots', error);
    }
  }
}
