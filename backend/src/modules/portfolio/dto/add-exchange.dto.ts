import { IsEnum, IsString, IsOptional, MinLength } from 'class-validator';
import { ExchangeName } from '@prisma/client';

export class AddExchangeDto {
  @IsEnum(ExchangeName)
  exchange: ExchangeName;

  @IsString()
  @MinLength(10)
  apiKey: string;

  @IsString()
  @MinLength(10)
  apiSecret: string;

  @IsOptional()
  @IsString()
  passphrase?: string; // Requis uniquement pour KuCoin
}
