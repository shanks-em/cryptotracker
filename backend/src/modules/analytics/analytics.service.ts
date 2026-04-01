import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { PriceService }  from '../price/price.service';
import Decimal from 'decimal.js';

export interface AssetAnalytics {
  assetId:              string;
  symbol:               string;
  name:                 string;
  iconUrl:              string | null;
  quantity:             number;
  avgCostBasis:         number;
  currentPrice:         number;
  currentValue:         number;
  costBasisTotal:       number;
  unrealizedPnl:        number;
  unrealizedPnlPercent: number;
  realizedPnl:          number;
  totalPnl:             number;
  allocation:           number;
}

export interface PortfolioAnalytics {
  portfolioId:        string;
  name:               string;
  totalValue:         number;
  totalCostBasis:     number;
  totalUnrealizedPnl: number;
  totalRealizedPnl:   number;
  totalPnl:           number;
  totalRoi:           number;
  assets:             AssetAnalytics[];
  performanceHistory: Array<{ date: Date; value: number }>;
}

interface GlobalTotals {
  totalValue:         number;
  totalCostBasis:     number;
  totalUnrealizedPnl: number;
  totalRealizedPnl:   number;
  totalPnl:           number;
}

// Sanitise NaN et Infinity → 0
function safe(n: number): number {
  return isFinite(n) && !isNaN(n) ? n : 0;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private prisma: PrismaService,
    private price:  PriceService,
  ) {}

  async getPortfolioAnalytics(
    portfolioId: string,
    userId:      string,
  ): Promise<PortfolioAnalytics> {

    const portfolio = await this.prisma.portfolio.findUnique({
      where:   { id: portfolioId },
      include: {
        assets: {
          include: {
            asset: { include: { currentPrice: true } },
          },
        },
      },
    });

    if (!portfolio)                  throw new NotFoundException('Portfolio not found');
    if (portfolio.userId !== userId) throw new ForbiddenException('Access denied');

    // Récupère tous les prix en bulk
    const coingeckoIds = portfolio.assets.map(
      (pa: { asset: { coingeckoId: string } }) => pa.asset.coingeckoId,
    );
    const prices = await this.price.getBulkPrices(coingeckoIds);

    // ── Première passe : valeur totale ────────────────────────
    let totalValue = new Decimal(0);

    const intermediate = portfolio.assets.map((pa: {
      assetId:      string;
      quantity:     { toString: () => string };
      avgCostBasis: { toString: () => string };
      realizedPnl:  { toString: () => string };
      asset: {
        symbol:      string;
        name:        string;
        iconUrl:     string | null;
        coingeckoId: string;
      };
    }) => {
      const currentPrice = prices[pa.asset.coingeckoId] ?? 0;
      const qty          = new Decimal(pa.quantity.toString());
      const currentValue = qty.mul(currentPrice);
      totalValue         = totalValue.plus(currentValue);
      return { pa, currentPrice, currentValue };
    });

    // ── Deuxième passe : métriques par asset ──────────────────
    let totalCostBasis   = new Decimal(0);
    let totalRealizedPnl = new Decimal(0);

    const assets: AssetAnalytics[] = intermediate.map(({ pa, currentPrice, currentValue }: {
      pa:           typeof intermediate[0]['pa'];
      currentPrice: number;
      currentValue: Decimal;
    }) => {
      const qty         = new Decimal(pa.quantity.toString());
      const avgCost     = new Decimal(pa.avgCostBasis.toString());
      const realizedPnl = new Decimal(pa.realizedPnl.toString());
      const costBasis   = qty.mul(avgCost);

      // Pour les exchanges syncés : avgCostBasis = 0
      // On utilise la valeur actuelle comme base pour ne pas fausser les totaux
      const effectiveCostBasis = costBasis.isZero() ? currentValue : costBasis;

      // PnL non réalisé = 0 si coût inconnu (exchange sync sans historique d'achat)
      const unrealizedPnl = costBasis.isZero()
        ? new Decimal(0)
        : currentValue.minus(costBasis);

      const unrealizedPnlPct = effectiveCostBasis.gt(0)
        ? unrealizedPnl.div(effectiveCostBasis).mul(100)
        : new Decimal(0);

      // On ajoute le coût effectif pour le calcul du ROI global
      totalCostBasis   = totalCostBasis.plus(effectiveCostBasis);
      totalRealizedPnl = totalRealizedPnl.plus(realizedPnl);

      const allocation = totalValue.gt(0)
        ? currentValue.div(totalValue).mul(100).toNumber()
        : 0;

      return {
        assetId:              pa.assetId,
        symbol:               pa.asset.symbol,
        name:                 pa.asset.name,
        iconUrl:              pa.asset.iconUrl,
        quantity:             safe(parseFloat(qty.toFixed(8))),
        avgCostBasis:         safe(parseFloat(avgCost.toFixed(8))),
        currentPrice:         safe(currentPrice),
        currentValue:         safe(parseFloat(currentValue.toFixed(2))),
        costBasisTotal:       safe(parseFloat(effectiveCostBasis.toFixed(2))),
        unrealizedPnl:        safe(parseFloat(unrealizedPnl.toFixed(2))),
        unrealizedPnlPercent: safe(parseFloat(unrealizedPnlPct.toFixed(2))),
        realizedPnl:          safe(parseFloat(realizedPnl.toFixed(2))),
        totalPnl:             safe(parseFloat(unrealizedPnl.plus(realizedPnl).toFixed(2))),
        allocation:           safe(parseFloat(allocation.toFixed(2))),
      };
    });

    const totalUnrealizedPnl = totalValue.minus(totalCostBasis);
    const totalPnl           = totalUnrealizedPnl.plus(totalRealizedPnl);
    const totalRoi           = totalCostBasis.gt(0)
      ? totalPnl.div(totalCostBasis).mul(100).toNumber()
      : 0;

    const performanceHistory = await this.getPerformanceHistory(portfolioId, 30);

    return {
      portfolioId,
      name:               portfolio.name,
      totalValue:         safe(parseFloat(totalValue.toFixed(2))),
      totalCostBasis:     safe(parseFloat(totalCostBasis.toFixed(2))),
      totalUnrealizedPnl: safe(parseFloat(totalUnrealizedPnl.toFixed(2))),
      totalRealizedPnl:   safe(parseFloat(totalRealizedPnl.toFixed(2))),
      totalPnl:           safe(parseFloat(totalPnl.toFixed(2))),
      totalRoi:           safe(parseFloat(totalRoi.toFixed(2))),
      assets:             assets.sort((a, b) => b.currentValue - a.currentValue),
      performanceHistory,
    };
  }

  async getGlobalAnalytics(userId: string) {
    const portfolios = await this.prisma.portfolio.findMany({
      where:  { userId, isArchived: false },
      select: { id: true },
    });

    const analyticsResults: PortfolioAnalytics[] = await Promise.all(
      portfolios.map((p: { id: string }) =>
        this.getPortfolioAnalytics(p.id, userId),
      ),
    );

    const totals = analyticsResults.reduce(
      (acc: GlobalTotals, p: PortfolioAnalytics): GlobalTotals => ({
        totalValue:         acc.totalValue         + p.totalValue,
        totalCostBasis:     acc.totalCostBasis     + p.totalCostBasis,
        totalUnrealizedPnl: acc.totalUnrealizedPnl + p.totalUnrealizedPnl,
        totalRealizedPnl:   acc.totalRealizedPnl   + p.totalRealizedPnl,
        totalPnl:           acc.totalPnl           + p.totalPnl,
      }),
      {
        totalValue:         0,
        totalCostBasis:     0,
        totalUnrealizedPnl: 0,
        totalRealizedPnl:   0,
        totalPnl:           0,
      },
    );

    const totalRoi = totals.totalCostBasis > 0
      ? (totals.totalPnl / totals.totalCostBasis) * 100
      : 0;

    return {
      ...totals,
      totalRoi:   safe(parseFloat(totalRoi.toFixed(2))),
      portfolios: analyticsResults,
    };
  }

  private async getPerformanceHistory(portfolioId: string, days: number) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const snapshots = await this.prisma.portfolioSnapshot.findMany({
      where:   { portfolioId, snapshotDate: { gte: since } },
      orderBy: { snapshotDate: 'asc' },
    });

    return snapshots.map((s: {
      snapshotDate:  Date;
      totalValueUsd: { toString: () => string };
    }) => ({
      date:  s.snapshotDate,
      value: safe(parseFloat(s.totalValueUsd.toString())),
    }));
  }
}
