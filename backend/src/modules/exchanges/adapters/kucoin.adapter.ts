import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';
import { IExchangeAdapter, ExchangeBalance, ExchangeTransaction } from './exchange.adapter';

@Injectable()
export class KuCoinAdapter implements IExchangeAdapter {
  readonly name = 'KUCOIN';
  private readonly baseUrl = 'https://api.kucoin.com';
  private readonly logger  = new Logger(KuCoinAdapter.name);

  /**
   * KuCoin utilise une signature différente : HMAC-SHA256 de timestamp+method+path+body
   */
  private sign(apiSecret: string, timestamp: number, method: string, path: string): string {
    const str = `${timestamp}${method}${path}`;
    return crypto
      .createHmac('sha256', apiSecret)
      .update(str)
      .digest('base64');
  }

  private async request<T>(
    path:        string,
    apiKey:      string,
    apiSecret:   string,
    passphrase:  string,
  ): Promise<T> {
    const timestamp = Date.now();
    const signature = this.sign(apiSecret, timestamp, 'GET', path);

    // KuCoin requiert aussi la passphrase signée
    const passphraseSign = crypto
      .createHmac('sha256', apiSecret)
      .update(passphrase)
      .digest('base64');

    const response = await axios.get<T>(`${this.baseUrl}${path}`, {
      headers: {
        'KC-API-KEY':         apiKey,
        'KC-API-SIGN':        signature,
        'KC-API-TIMESTAMP':   timestamp.toString(),
        'KC-API-PASSPHRASE':  passphraseSign,
        'KC-API-KEY-VERSION': '2',
      },
      timeout: 10000,
    });

    return response.data;
  }

  async validateCredentials(
    apiKey: string, apiSecret: string, passphrase?: string,
  ): Promise<boolean> {
    if (!passphrase) return false;
    try {
      await this.request('/api/v1/accounts', apiKey, apiSecret, passphrase);
      return true;
    } catch {
      return false;
    }
  }

  async fetchBalances(
    apiKey: string, apiSecret: string, passphrase?: string,
  ): Promise<ExchangeBalance[]> {
    if (!passphrase) throw new Error('KuCoin requires a passphrase');

    const response = await this.request<{
      data: Array<{ currency: string; available: string; holds: string }>;
    }>('/api/v1/accounts', apiKey, apiSecret, passphrase);

    return response.data
      .map((a) => ({
        asset:  a.currency,
        free:   parseFloat(a.available),
        locked: parseFloat(a.holds),
        total:  parseFloat(a.available) + parseFloat(a.holds),
      }))
      .filter((b) => b.total > 0);
  }

  async fetchTransactions(
    apiKey: string, apiSecret: string, passphrase?: string,
  ): Promise<ExchangeTransaction[]> {
    this.logger.warn('KuCoin fetchTransactions not fully implemented');
    return [];
  }
}
