import { IsString, IsEnum, IsOptional, Matches, MaxLength } from 'class-validator';
import { BlockchainNetwork } from '@prisma/client';

export class AddWalletDto {
  @IsEnum(BlockchainNetwork)
  network: BlockchainNetwork;

  @IsString()
  @Matches(/^(0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59})$/, {
    message: 'Invalid blockchain address',
  })
  address: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;
}
