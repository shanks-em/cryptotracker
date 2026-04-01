import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard }     from '../../common/guards/jwt-auth.guard';
import { CurrentUser }      from '../../common/decorators/current-user.decorator';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  /**
   * GET /api/v1/analytics/global
   * Vue consolidée de tous les portfolios de l'utilisateur
   */
  @Get('global')
  getGlobal(@CurrentUser('id') userId: string) {
    return this.analyticsService.getGlobalAnalytics(userId);
  }

  /**
   * GET /api/v1/analytics/portfolio/:id
   * Analytics détaillé d'un portfolio
   */
  @Get('portfolio/:id')
  getPortfolio(
    @Param('id')       id:     string,
    @CurrentUser('id') userId: string,
  ) {
    return this.analyticsService.getPortfolioAnalytics(id, userId);
  }
}
