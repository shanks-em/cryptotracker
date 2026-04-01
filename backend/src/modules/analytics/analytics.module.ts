import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService }    from './analytics.service';
import { PriceModule }         from '../price/price.module';

@Module({
  imports:     [PriceModule],
  controllers: [AnalyticsController],
  providers:   [AnalyticsService],
})
export class AnalyticsModule {}
