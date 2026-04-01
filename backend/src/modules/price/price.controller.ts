import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { PriceService, CoinGeckoSearchResult } from './price.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('prices')
@UseGuards(JwtAuthGuard)
export class PriceController {
  constructor(private priceService: PriceService) {}

  /**
   * GET /api/v1/prices/search?q=bitcoin
   * Recherche un asset par nom ou symbole via CoinGecko
   */
  @Get('search')
  async search(@Query('q') query: string): Promise<CoinGeckoSearchResult[]> {
    return this.priceService.searchAssets(query || '');
  }

  /**
   * GET /api/v1/prices/:coingeckoId
   * Retourne le prix actuel d'un asset
   */
  @Get(':coingeckoId')
  async getPrice(@Param('coingeckoId') coingeckoId: string): Promise<number> {
    return this.priceService.getPrice(coingeckoId);
  }
}
