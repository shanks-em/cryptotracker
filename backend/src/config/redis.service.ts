import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  onModuleInit() {
    this.client = new Redis({
      host:     process.env.REDIS_HOST     || 'localhost',
      port:     parseInt(process.env.REDIS_PORT || '6379'),
      // Mot de passe — undefined si non défini (Redis sans auth)
      password: process.env.REDIS_PASSWORD || undefined,
      // Reconnexion automatique avec backoff exponentiel
      retryStrategy: (times) => Math.min(times * 100, 3000),
      // Évite les reconnexions infinies si l'auth échoue
      maxRetriesPerRequest: 3,
    });

    this.client.on('connect', () =>
      this.logger.log('Redis connected'),
    );

    this.client.on('error', (err) =>
      this.logger.error(`Redis error: ${err.message} | code: ${(err as NodeJS.ErrnoException).code}`),
      //this.logger.error('Redis error', err.message),
    
    );

    this.client.on('ready', () =>
      this.logger.log('Redis ready'),
    );
  }

  async onModuleDestroy() {
    await this.client.quit();
    this.logger.log('Redis disconnected');
  }

  // ─── Méthodes de base ───────────────────────────────────────

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.setex(key, ttlSeconds, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern);
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    if (keys.length === 0) return [];
    return this.client.mget(...keys);
  }

  async mset(pairs: Record<string, string>, ttlSeconds?: number): Promise<void> {
    const pipeline = this.client.pipeline();
    for (const [key, value] of Object.entries(pairs)) {
      if (ttlSeconds) {
        pipeline.setex(key, ttlSeconds, value);
      } else {
        pipeline.set(key, value);
      }
    }
    await pipeline.exec();
  }
}
