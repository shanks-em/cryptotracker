import { PrismaService } from '../../config/prisma.service';
export declare class CostBasisService {
    private prisma;
    constructor(prisma: PrismaService);
    processBuy(portfolioId: string, assetId: string, quantity: number, priceUsd: number, feeUsd?: number): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        portfolioId: string;
        assetId: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        avgCostBasis: import("@prisma/client/runtime/library").Decimal;
        realizedPnl: import("@prisma/client/runtime/library").Decimal;
    }>;
    processSell(portfolioId: string, assetId: string, quantity: number, priceUsd: number, feeUsd?: number): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        portfolioId: string;
        assetId: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        avgCostBasis: import("@prisma/client/runtime/library").Decimal;
        realizedPnl: import("@prisma/client/runtime/library").Decimal;
    }>;
    processTransfer(portfolioId: string, assetId: string, quantity: number, isInbound: boolean): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        portfolioId: string;
        assetId: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        avgCostBasis: import("@prisma/client/runtime/library").Decimal;
        realizedPnl: import("@prisma/client/runtime/library").Decimal;
    }>;
}
