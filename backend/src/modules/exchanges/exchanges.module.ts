import { Module } from '@nestjs/common';
import { ExchangesService }  from './exchanges.service';
import { BinanceAdapter }    from './adapters/binance.adapter';
import { KuCoinAdapter }     from './adapters/kucoin.adapter';

@Module({
  providers: [ExchangesService, BinanceAdapter, KuCoinAdapter],
  exports:   [ExchangesService],
})
export class ExchangesModule {}
