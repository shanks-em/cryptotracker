import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { RedisModule }    from './config/redis.module';

import { PrismaModule } from './config/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PortfolioModule } from './modules/portfolio/portfolio.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { PriceModule } from './modules/price/price.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ExchangesModule } from './modules/exchanges/exchanges.module';

@Module({
  imports: [
    // ─── Config globale (.env) ────────────────────────────
    ConfigModule.forRoot({ isGlobal: true }),

    // ─── Scheduler (cron jobs) ────────────────────────────
    ScheduleModule.forRoot(),

    // ─── Rate limiting : 100 req/min par IP ───────────────
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    // ─── Modules applicatifs ──────────────────────────────
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    PortfolioModule,
    TransactionsModule,
    PriceModule,
    AnalyticsModule,
    ExchangesModule,
  ],
  providers: [
    // Active le rate limiting globalement
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
