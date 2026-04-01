import { Module } from '@nestjs/common';
import { PortfolioController } from './portfolio.controller';
import { PortfolioService }    from './portfolio.service';
import { ExchangesModule }     from '../exchanges/exchanges.module';

@Module({
  imports:     [ExchangesModule],
  controllers: [PortfolioController],
  providers:   [PortfolioService],
  exports:     [PortfolioService],
})
export class PortfolioModule {}
