import {
  IsString,
  IsEnum,
  IsOptional,
  MaxLength,
  Matches,
} from 'class-validator';
import { PortfolioType } from '@prisma/client';

export class CreatePortfolioDto {
  @IsString()
  @MaxLength(50)
  name: string;

  @IsEnum(PortfolioType)
  type: PortfolioType;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Color must be a valid hex color (e.g. #3B82F6)' })
  color?: string;
}
