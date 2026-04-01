import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
export declare class TransactionsController {
    private transactionsService;
    constructor(transactionsService: TransactionsService);
    findByPortfolio(portfolioId: string, userId: string, page?: number, limit?: number): Promise<{
        data: ({
            asset: {
                symbol: string;
                name: string;
                iconUrl: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            type: import(".prisma/client").$Enums.TransactionType;
            portfolioId: string;
            assetId: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            priceUsd: import("@prisma/client/runtime/library").Decimal;
            feeUsd: import("@prisma/client/runtime/library").Decimal;
            feeAssetId: string | null;
            notes: string | null;
            txHash: string | null;
            executedAt: Date;
            totalValue: import("@prisma/client/runtime/library").Decimal;
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    create(userId: string, dto: CreateTransactionDto): Promise<{
        asset: {
            symbol: string;
            id: string;
            coingeckoId: string;
            name: string;
            iconUrl: string | null;
            createdAt: Date;
            updatedAt: Date;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.TransactionType;
        portfolioId: string;
        assetId: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        priceUsd: import("@prisma/client/runtime/library").Decimal;
        feeUsd: import("@prisma/client/runtime/library").Decimal;
        feeAssetId: string | null;
        notes: string | null;
        txHash: string | null;
        executedAt: Date;
        totalValue: import("@prisma/client/runtime/library").Decimal;
    }>;
    delete(id: string, userId: string): Promise<{
        success: boolean;
    }>;
}
