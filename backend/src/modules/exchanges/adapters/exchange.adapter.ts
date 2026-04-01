/**
 * Interface commune à tous les adapters d'exchange.
 * Ajouter un nouvel exchange = implémenter cette interface.
 */
export interface ExchangeBalance {
  asset:  string;  // Ticker (ex: "BTC")
  free:   number;  // Quantité disponible
  locked: number;  // Quantité bloquée (ordres ouverts)
  total:  number;  // free + locked
}

export interface ExchangeTransaction {
  symbol:       string;
  type:         'BUY' | 'SELL';
  quantity:     number;
  priceUsd:     number;
  feeAmount:    number;
  feeAsset:     string;
  executedAt:   Date;
  exchangeRef:  string;  // ID unique côté exchange
}

export interface IExchangeAdapter {
  readonly name: string;

  /**
   * Valide les credentials sans effectuer d'opération
   */
  validateCredentials(apiKey: string, apiSecret: string, passphrase?: string): Promise<boolean>;

  /**
   * Récupère les soldes actuels (read-only)
   */
  fetchBalances(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeBalance[]>;

  /**
   * Récupère l'historique des transactions (read-only)
   */
  fetchTransactions(apiKey: string, apiSecret: string, passphrase?: string): Promise<ExchangeTransaction[]>;
}
