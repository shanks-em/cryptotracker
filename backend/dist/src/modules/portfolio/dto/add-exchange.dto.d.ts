import { ExchangeName } from '@prisma/client';
export declare class AddExchangeDto {
    exchange: ExchangeName;
    apiKey: string;
    apiSecret: string;
    passphrase?: string;
}
