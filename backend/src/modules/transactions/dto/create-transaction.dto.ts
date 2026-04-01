import {
  IsString, IsEnum, IsNumber, IsPositive, IsOptional,
  IsDateString, Min,
} from 'class-validator';
import { TransactionType } from '@prisma/client';

export class CreateTransactionDto {
  @IsString()
  portfolioId: string;

  @IsString()
  assetId: string;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsNumber({ maxDecimalPlaces: 18 })
  @IsPositive()
  quantity: number;

  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  priceUsd: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  feeUsd?: number;

  @IsOptional()
  @IsString()
  feeAssetId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  txHash?: string;

  @IsDateString()
  executedAt: string;
}
