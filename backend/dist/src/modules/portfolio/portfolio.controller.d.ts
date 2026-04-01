import { PortfolioService } from './portfolio.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { AddExchangeDto } from './dto/add-exchange.dto';
import { AddWalletDto } from './dto/add-wallet.dto';
export declare class PortfolioController {
    private portfolioService;
    constructor(portfolioService: PortfolioService);
    findAll(userId: string): Promise<({
        exchangeConnection: {
            exchange: import(".prisma/client").$Enums.ExchangeName;
            isActive: boolean;
            lastSyncAt: Date | null;
            syncError: string | null;
        } | null;
        walletConnection: {
            network: import(".prisma/client").$Enums.BlockchainNetwork;
            address: string;
            isActive: boolean;
        } | null;
        _count: {
            transactions: number;
            assets: number;
        };
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.PortfolioType;
        userId: string;
        description: string | null;
        color: string;
        isArchived: boolean;
    })[]>;
    findOne(id: string, userId: string): Promise<{
        exchangeConnection: {
            exchange: import(".prisma/client").$Enums.ExchangeName;
            isActive: boolean;
            lastSyncAt: Date | null;
        } | null;
        walletConnection: {
            network: import(".prisma/client").$Enums.BlockchainNetwork;
            address: string;
            isActive: boolean;
        } | null;
        assets: ({
            asset: {
                currentPrice: {
                    id: string;
                    updatedAt: Date;
                    assetId: string;
                    priceUsd: import("@prisma/client/runtime/library").Decimal;
                    priceChange24h: import("@prisma/client/runtime/library").Decimal;
                    marketCap: import("@prisma/client/runtime/library").Decimal | null;
                    volume24h: import("@prisma/client/runtime/library").Decimal | null;
                } | null;
            } & {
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
            portfolioId: string;
            assetId: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            avgCostBasis: import("@prisma/client/runtime/library").Decimal;
            realizedPnl: import("@prisma/client/runtime/library").Decimal;
        })[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.PortfolioType;
        userId: string;
        description: string | null;
        color: string;
        isArchived: boolean;
    }>;
    create(userId: string, dto: CreatePortfolioDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.PortfolioType;
        userId: string;
        description: string | null;
        color: string;
        isArchived: boolean;
    }>;
    update(id: string, userId: string, dto: Partial<CreatePortfolioDto>): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        type: import(".prisma/client").$Enums.PortfolioType;
        userId: string;
        description: string | null;
        color: string;
        isArchived: boolean;
    }>;
    delete(id: string, userId: string): Promise<{
        success: boolean;
    }>;
    addExchange(id: string, userId: string, dto: AddExchangeDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        exchange: import(".prisma/client").$Enums.ExchangeName;
        portfolioId: string;
        apiKeyEncrypted: string;
        apiSecretEncrypted: string;
        iv: string;
        passphraseEncrypted: string | null;
        isActive: boolean;
        lastSyncAt: Date | null;
        syncError: string | null;
    }>;
    addWallet(id: string, userId: string, dto: AddWalletDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        network: import(".prisma/client").$Enums.BlockchainNetwork;
        address: string;
        label: string | null;
        portfolioId: string;
        isActive: boolean;
        lastSyncAt: Date | null;
    }>;
    sync(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
