import { Module } from '@nestjs/common';
import { TransactionsController } from './transactions.controller';
import { TransactionsService }    from './transactions.service';
import { CostBasisService }       from './cost-basis.service';

@Module({
  controllers: [TransactionsController],
  providers:   [TransactionsService, CostBasisService],
  exports:     [TransactionsService],
})
export class TransactionsModule {}
