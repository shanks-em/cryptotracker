import { PrismaService } from '../../config/prisma.service';
import { PriceService } from '../price/price.service';
export interface AssetAnalytics {
    assetId: string;
    symbol: string;
    name: string;
    iconUrl: string | null;
    quantity: number;
    avgCostBasis: number;
    currentPrice: number;
    currentValue: number;
    costBasisTotal: number;
    unrealizedPnl: number;
    unrealizedPnlPercent: number;
    realizedPnl: number;
    totalPnl: number;
    allocation: number;
}
export interface PortfolioAnalytics {
    portfolioId: string;
    name: string;
    totalValue: number;
    totalCostBasis: number;
    totalUnrealizedPnl: number;
    totalRealizedPnl: number;
    totalPnl: number;
    totalRoi: number;
    assets: AssetAnalytics[];
    performanceHistory: Array<{
        date: Date;
        value: number;
    }>;
}
export declare class AnalyticsService {
    private prisma;
    private price;
    constructor(prisma: PrismaService, price: PriceService);
    getPortfolioAnalytics(portfolioId: string, userId: string): Promise<PortfolioAnalytics>;
    getGlobalAnalytics(userId: string): Promise<{
        totalRoi: number;
        portfolios: PortfolioAnalytics[];
        totalValue: number;
        totalCostBasis: number;
        totalUnrealizedPnl: number;
        totalRealizedPnl: number;
        totalPnl: number;
    }>;
    private getPerformanceHistory;
}
