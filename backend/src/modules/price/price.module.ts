import { Module } from '@nestjs/common';
import { PriceService }       from './price.service';
import { PriceCacheService }  from './price.cache.service';
import { PriceScheduler }     from './price.scheduler';
import { PriceController }    from './price.controller';

@Module({
  controllers: [PriceController],
  providers:   [PriceService, PriceCacheService, PriceScheduler],
  exports:     [PriceService],
})
export class PriceModule {}
