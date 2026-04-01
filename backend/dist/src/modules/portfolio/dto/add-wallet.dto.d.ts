import { BlockchainNetwork } from '@prisma/client';
export declare class AddWalletDto {
    network: BlockchainNetwork;
    address: string;
    label?: string;
}
