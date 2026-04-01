import { PriceService } from './price.service';
import { PrismaService } from '../../config/prisma.service';
export declare class PriceScheduler {
    private priceService;
    private prisma;
    private readonly logger;
    constructor(priceService: PriceService, prisma: PrismaService);
    refreshPrices(): Promise<void>;
    snapshotPortfolios(): Promise<void>;
}
