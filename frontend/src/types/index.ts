// =============================================================================
// CryptoTracker — Types TypeScript partagés
// =============================================================================

// ─── Auth ─────────────────────────────────────────────────────

export interface User {
  id:        string
  email:     string
  username:  string
  currency:  string
  createdAt: string
}

export interface AuthResponse {
  user:         User
  accessToken:  string
  refreshToken: string
}

// ─── Portfolio ────────────────────────────────────────────────

export type PortfolioType  = 'MANUAL' | 'EXCHANGE' | 'WALLET'
export type ExchangeName   = 'BINANCE' | 'KUCOIN' | 'KRAKEN' | 'COINBASE'
export type NetworkName    = 'ETHEREUM' | 'BSC' | 'POLYGON' | 'SOLANA' | 'BITCOIN'

export interface Portfolio {
  id:          string
  userId:      string
  name:        string
  description: string | null
  type:        PortfolioType
  color:       string
  isArchived:  boolean
  createdAt:   string
  updatedAt:   string
  exchangeConnection?: {
    exchange:   ExchangeName
    isActive:   boolean
    lastSyncAt: string | null
    syncError:  string | null
  }
  walletConnection?: {
    address:   string
    network:   NetworkName
    isActive:  boolean
  }
  _count?: {
    assets:       number
    transactions: number
  }
}

// ─── Asset ────────────────────────────────────────────────────

export interface Asset {
  id:          string
  coingeckoId: string
  symbol:      string
  name:        string
  iconUrl:     string | null
}

export interface CurrentPrice {
  priceUsd:       number
  priceChange24h: number
  marketCap:      number | null
  volume24h:      number | null
  updatedAt:      string
}

export interface CoinGeckoSearchResult {
  id:     string
  symbol: string
  name:   string
  thumb:  string
}

// ─── Transaction ─────────────────────────────────────────────

export type TransactionType =
  | 'BUY'
  | 'SELL'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'REWARD'
  | 'FEE'

export interface Transaction {
  id:          string
  portfolioId: string
  assetId:     string
  type:        TransactionType
  quantity:    number
  priceUsd:    number
  totalValue:  number
  feeUsd:      number
  notes:       string | null
  txHash:      string | null
  executedAt:  string
  createdAt:   string
  asset: {
    symbol:  string
    name:    string
    iconUrl: string | null
  }
}

export interface CreateTransactionDto {
  portfolioId: string
  assetId:     string
  type:        TransactionType
  quantity:    number
  priceUsd:    number
  feeUsd?:     number
  notes?:      string
  txHash?:     string
  executedAt:  string
}

// ─── Analytics ───────────────────────────────────────────────

export interface AssetAnalytics {
  assetId:              string
  symbol:               string
  name:                 string
  iconUrl:              string | null
  quantity:             number
  avgCostBasis:         number
  currentPrice:         number
  currentValue:         number
  costBasisTotal:       number
  unrealizedPnl:        number
  unrealizedPnlPercent: number
  realizedPnl:          number
  totalPnl:             number
  allocation:           number
}

export interface PortfolioAnalytics {
  portfolioId:        string
  name:               string
  totalValue:         number
  totalCostBasis:     number
  totalUnrealizedPnl: number
  totalRealizedPnl:   number
  totalPnl:           number
  totalRoi:           number
  assets:             AssetAnalytics[]
  performanceHistory: PerformancePoint[]
}

export interface GlobalAnalytics {
  totalValue:         number
  totalCostBasis:     number
  totalUnrealizedPnl: number
  totalRealizedPnl:   number
  totalPnl:           number
  totalRoi:           number
  portfolios:         PortfolioAnalytics[]
}

export interface PerformancePoint {
  date:  string
  value: number
}

// ─── API Générique ────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total:      number
    page:       number
    limit:      number
    totalPages: number
  }
}
