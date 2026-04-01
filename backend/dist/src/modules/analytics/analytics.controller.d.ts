import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private analyticsService;
    constructor(analyticsService: AnalyticsService);
    getGlobal(userId: string): Promise<{
        totalRoi: number;
        portfolios: import("./analytics.service").PortfolioAnalytics[];
        totalValue: number;
        totalCostBasis: number;
        totalUnrealizedPnl: number;
        totalRealizedPnl: number;
        totalPnl: number;
    }>;
    getPortfolio(id: string, userId: string): Promise<import("./analytics.service").PortfolioAnalytics>;
}
