import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';
import { IExchangeAdapter, ExchangeBalance, ExchangeTransaction } from './exchange.adapter';

@Injectable()
export class BinanceAdapter implements IExchangeAdapter {
  readonly name = 'BINANCE';
  private readonly baseUrl = 'https://api.binance.com';
  private readonly logger  = new Logger(BinanceAdapter.name);

  /**
   * Signature HMAC-SHA256 requise par l'API Binance
   */
  private sign(queryString: string, apiSecret: string): string {
    return crypto
      .createHmac('sha256', apiSecret)
      .update(queryString)
      .digest('hex');
  }

  /**
   * Requête signée vers l'API Binance
   */
  private async request<T>(
    path:      string,
    apiKey:    string,
    apiSecret: string,
    params:    Record<string, string | number> = {},
  ): Promise<T> {
    const timestamp   = Date.now();
    const queryParams = { ...params, timestamp };
    const queryString = new URLSearchParams(
      Object.entries(queryParams).map(([k, v]) => [k, v.toString()]),
    ).toString();
    const signature = this.sign(queryString, apiSecret);

    const response = await axios.get<T>(`${this.baseUrl}${path}`, {
      params:  { ...queryParams, signature },
      headers: { 'X-MBX-APIKEY': apiKey },
      timeout: 10000,
    });

    return response.data;
  }

  async validateCredentials(apiKey: string, apiSecret: string): Promise<boolean> {
    try {
      await this.request('/api/v3/account', apiKey, apiSecret);
      return true;
    } catch {
      return false;
    }
  }

  async fetchBalances(apiKey: string, apiSecret: string): Promise<ExchangeBalance[]> {
    const account = await this.request<{
      balances: Array<{ asset: string; free: string; locked: string }>;
    }>('/api/v3/account', apiKey, apiSecret);

    return account.balances
      .map((b) => ({
        asset:  b.asset,
        free:   parseFloat(b.free),
        locked: parseFloat(b.locked),
        total:  parseFloat(b.free) + parseFloat(b.locked),
      }))
      .filter((b) => b.total > 0); // Ignore les soldes à zéro
  }

  async fetchTransactions(apiKey: string, apiSecret: string): Promise<ExchangeTransaction[]> {
    // Note : Binance nécessite un symbol pour fetchMyTrades
    // Dans un contexte réel, on itèrerait sur les symbols disponibles
    // Pour cette implémentation, on retourne un tableau vide
    // et on se base sur les balances pour la sync initiale
    this.logger.warn('Binance fetchTransactions requires per-symbol queries');
    return [];
  }
}
