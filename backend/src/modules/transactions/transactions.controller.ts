import {
  Controller, Get, Post, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private transactionsService: TransactionsService) {}

  /**
   * GET /api/v1/transactions/portfolio/:portfolioId
   * Liste les transactions d'un portfolio (paginées)
   */
  @Get('portfolio/:portfolioId')
  findByPortfolio(
    @Param('portfolioId') portfolioId: string,
    @CurrentUser('id')    userId:      string,
    @Query('page')        page         = 1,
    @Query('limit')       limit        = 50,
  ) {
    return this.transactionsService.findByPortfolio(
      portfolioId, userId,
      Number(page), Number(limit),
    );
  }

  /**
   * POST /api/v1/transactions
   * Crée une nouvelle transaction
   */
  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateTransactionDto) {
    return this.transactionsService.create(userId, dto);
  }

  /**
   * DELETE /api/v1/transactions/:id
   * Supprime une transaction
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.transactionsService.delete(id, userId);
  }
}
