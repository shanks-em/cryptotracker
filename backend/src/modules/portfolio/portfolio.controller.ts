import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { PortfolioService } from './portfolio.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { AddExchangeDto } from './dto/add-exchange.dto';
import { AddWalletDto } from './dto/add-wallet.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('portfolios')
@UseGuards(JwtAuthGuard) // Toutes les routes sont protégées
export class PortfolioController {
  constructor(private portfolioService: PortfolioService) {}

  /** GET /api/v1/portfolios — Liste tous les portfolios de l'utilisateur */
  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.portfolioService.findAllByUser(userId);
  }

  /** GET /api/v1/portfolios/:id — Détail d'un portfolio */
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.portfolioService.findOne(id, userId);
  }

  /** POST /api/v1/portfolios — Créer un portfolio */
  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreatePortfolioDto) {
    return this.portfolioService.create(userId, dto);
  }

  /** PATCH /api/v1/portfolios/:id — Modifier un portfolio */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: Partial<CreatePortfolioDto>,
  ) {
    return this.portfolioService.update(id, userId, dto);
  }

  /** DELETE /api/v1/portfolios/:id — Supprimer un portfolio */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.portfolioService.delete(id, userId);
  }

  /** POST /api/v1/portfolios/:id/exchange — Connecter un exchange */
  @Post(':id/exchange')
  addExchange(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: AddExchangeDto,
  ) {
    return this.portfolioService.addExchange(id, userId, dto);
  }

  /** POST /api/v1/portfolios/:id/wallet — Connecter un wallet */
  @Post(':id/wallet')
  addWallet(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: AddWalletDto,
  ) {
    return this.portfolioService.addWallet(id, userId, dto);
  }

  /** POST /api/v1/portfolios/:id/sync — Synchroniser manuellement */
  @Post(':id/sync')
  @HttpCode(HttpStatus.OK)
  sync(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.portfolioService.syncPortfolio(id, userId);
  }
}
