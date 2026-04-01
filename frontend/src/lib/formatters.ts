// =============================================================================
// CryptoTracker — Fonctions de formatage
// =============================================================================

/**
 * Formate un montant en devise (ex: 12345.67 → "$12,345.67")
 */
export function formatCurrency(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000) {
    return new Intl.NumberFormat('en-US', {
      style:              'currency',
      currency:           'USD',
      notation:           'compact',
      maximumFractionDigits: 2,
    }).format(value)
  }

  return new Intl.NumberFormat('en-US', {
    style:              'currency',
    currency:           'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: Math.abs(value) < 1 ? 6 : 2,
  }).format(value)
}

/**
 * Formate un pourcentage avec signe (ex: 12.34 → "+12.34%")
 */
export function formatPercent(value: number, showSign = true): string {
  const sign = showSign && value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

/**
 * Formate une quantité crypto avec précision adaptée
 */
export function formatQuantity(value: number): string {
  if (value === 0)              return '0'
  if (Math.abs(value) < 0.0001) return value.toExponential(4)
  if (Math.abs(value) < 1)      return value.toFixed(6)
  if (Math.abs(value) < 1000)   return value.toFixed(4)
  return value.toFixed(2)
}

/**
 * Formate une date (ex: "Mar 15, 2024")
 */
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day:   'numeric',
    year:  'numeric',
  }).format(new Date(date))
}

/**
 * Formate une date avec heure (ex: "Mar 15, 2024 14:32")
 */
export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month:  'short',
    day:    'numeric',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

/**
 * Retourne la classe CSS Tailwind selon la valeur (PnL positif/négatif)
 */
export function pnlColor(value: number): string {
  if (value > 0) return 'text-emerald-400'
  if (value < 0) return 'text-red-400'
  return 'text-slate-400'
}

/**
 * Raccourcit une adresse blockchain (ex: 0x1234...5678)
 */
export function shortAddress(address: string, chars = 6): string {
  if (address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

/** Couleurs par exchange */
export const EXCHANGE_COLORS: Record<string, string> = {
  BINANCE:  '#F3BA2F',
  KUCOIN:   '#00A3FF',
  KRAKEN:   '#5741D9',
  COINBASE: '#0052FF',
}
