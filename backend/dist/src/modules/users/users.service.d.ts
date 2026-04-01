import { PrismaService } from '../../config/prisma.service';
export declare class UsersService {
    private prisma;
    constructor(prisma: PrismaService);
    findById(id: string): Promise<{
        id: string;
        createdAt: Date;
        email: string;
        username: string;
        currency: string;
    }>;
    findByEmail(email: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string;
        username: string;
        password: string;
        currency: string;
        timezone: string;
    } | null>;
    updatePreferences(id: string, data: {
        currency?: string;
        timezone?: string;
    }): Promise<{
        id: string;
        email: string;
        username: string;
        currency: string;
    }>;
}
