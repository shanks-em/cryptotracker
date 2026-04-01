import { TransactionType } from '@prisma/client';
export declare class CreateTransactionDto {
    portfolioId: string;
    assetId: string;
    type: TransactionType;
    quantity: number;
    priceUsd: number;
    feeUsd?: number;
    feeAssetId?: string;
    notes?: string;
    txHash?: string;
    executedAt: string;
}
