'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolio.store'
import { PortfolioChart }    from '@/components/charts/PortfolioChart'
import { AllocationChart }   from '@/components/charts/AllocationChart'
import { StatCard }          from '@/components/ui/StatCard'
import { ConnectExchangeModal } from '@/components/portfolio/ConnectExchangeModal'
import { ConnectWalletModal }   from '@/components/portfolio/ConnectWalletModal'
import { AddTransactionModal }  from '@/components/portfolio/AddTransactionModal'
import {
  formatCurrency, formatPercent, formatQuantity, pnlColor,
} from '@/lib/formatters'
import type { AssetAnalytics } from '@/types'

// ─── Asset Row ────────────────────────────────────────────────
function AssetRow({ asset }: { asset: AssetAnalytics }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-[#2D3748] last:border-0
                    hover:bg-[#1C2333]/50 px-2 -mx-2 rounded-lg transition-colors">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {asset.iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.iconUrl} alt={asset.symbol} className="w-8 h-8 rounded-full" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center
                          justify-center text-blue-400 text-xs font-bold shrink-0">
            {asset.symbol.slice(0, 2)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-200">{asset.symbol}</p>
          <p className="text-xs text-slate-500">{asset.name}</p>
        </div>
      </div>

      <div className="text-right hidden sm:block w-28">
        <p className="text-sm text-slate-300">{formatCurrency(asset.currentPrice)}</p>
        <p className={`text-xs ${pnlColor(asset.unrealizedPnlPercent)}`}>
          {formatPercent(asset.unrealizedPnlPercent)}
        </p>
      </div>

      <div className="text-right w-28">
        <p className="text-xs text-slate-500">{formatQuantity(asset.quantity)} {asset.symbol}</p>
        <p className="text-sm font-medium text-slate-200">{formatCurrency(asset.currentValue)}</p>
      </div>

      <div className="text-right w-28 hidden md:block">
        <p className={`text-sm font-medium ${pnlColor(asset.unrealizedPnl)}`}>
          {asset.unrealizedPnl >= 0 ? '+' : ''}{formatCurrency(asset.unrealizedPnl)}
        </p>
        <p className="text-xs text-slate-500">
          avg {formatCurrency(asset.avgCostBasis)}
        </p>
      </div>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────
export default function PortfolioDetailPage() {
  const params   = useParams()
  const router   = useRouter()
  const id       = params.id as string

  const {
    portfolios,
    portfolioAnalytics,
    fetchPortfolios,
    fetchPortfolioAnalytics,
    deletePortfolio,
    syncPortfolio,
    isSyncing,
  } = usePortfolioStore()

  const [showExchangeModal,    setShowExchangeModal]    = useState(false)
  const [showWalletModal,      setShowWalletModal]      = useState(false)
  const [showTransactionModal, setShowTransactionModal] = useState(false)
  const [isDeleting,           setIsDeleting]           = useState(false)

  useEffect(() => {
    fetchPortfolios()
    fetchPortfolioAnalytics(id)
  }, [id, fetchPortfolios, fetchPortfolioAnalytics])

  const portfolio = portfolios.find((p) => p.id === id)
  const analytics = portfolioAnalytics[id]

  // ─── Loading ─────────────────────────────────────────────
  if (!portfolio) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent
                          rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm">Loading portfolio...</p>
        </div>
      </div>
    )
  }

  const handleDelete = async () => {
    if (!confirm(`Delete "${portfolio.name}"? This cannot be undone.`)) return
    setIsDeleting(true)
    await deletePortfolio(id)
    router.push('/portfolio')
  }

  const handleSync = async () => {
    await syncPortfolio(id)
    await fetchPortfolioAnalytics(id)
  }

  const TYPE_COLORS: Record<string, string> = {
    MANUAL:   'bg-blue-500/10 text-blue-400',
    EXCHANGE: 'bg-yellow-500/10 text-yellow-400',
    WALLET:   'bg-purple-500/10 text-purple-400',
  }

  return (
    <div className="space-y-6">

      {/* ─── Header ──────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/portfolio" className="text-slate-500 hover:text-slate-300 text-sm">
              Portfolios
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300 text-sm">{portfolio.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: portfolio.color }} />
            <h1 className="text-2xl font-bold text-white">{portfolio.name}</h1>
            <span className={`badge ${TYPE_COLORS[portfolio.type]}`}>{portfolio.type}</span>
          </div>
          {portfolio.description && (
            <p className="text-slate-400 text-sm mt-1">{portfolio.description}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Bouton sync (exchange uniquement) */}
          {portfolio.type === 'EXCHANGE' && portfolio.exchangeConnection && (
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="btn-secondary text-sm"
            >
              {isSyncing ? '⏳ Syncing...' : '🔄 Sync'}
            </button>
          )}

          {/* Connecter exchange/wallet si pas encore connecté */}
          {portfolio.type === 'EXCHANGE' && !portfolio.exchangeConnection && (
            <button
              onClick={() => setShowExchangeModal(true)}
              className="btn-primary text-sm"
            >
              🔗 Connect Exchange
            </button>
          )}
          {portfolio.type === 'WALLET' && !portfolio.walletConnection && (
            <button
              onClick={() => setShowWalletModal(true)}
              className="btn-primary text-sm"
            >
              🔗 Connect Wallet
            </button>
          )}

          {/* Ajouter une transaction (manual uniquement) */}
          {portfolio.type === 'MANUAL' && (
            <button
              onClick={() => setShowTransactionModal(true)}
              className="btn-primary text-sm"
            >
              + Add Transaction
            </button>
          )}

          {/* Supprimer */}
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="btn-danger text-sm"
          >
            Delete
          </button>
        </div>
      </div>

      {/* ─── Connexion requise ───────────────────────── */}
      {portfolio.type === 'EXCHANGE' && !portfolio.exchangeConnection && (
        <div className="card border-yellow-500/30 bg-yellow-500/5 flex flex-col
                        items-center justify-center py-12 gap-4 text-center">
          <div className="w-14 h-14 rounded-full bg-yellow-500/10 flex items-center
                          justify-center text-2xl">
            🔗
          </div>
          <div>
            <p className="text-white font-semibold mb-1">Connect your Binance account</p>
            <p className="text-slate-400 text-sm max-w-sm">
              Add your read-only API key to automatically sync your balances.
              Your private key is never required.
            </p>
          </div>
          <button
            onClick={() => setShowExchangeModal(true)}
            className="btn-primary"
          >
            Connect Exchange
          </button>
        </div>
      )}

      {portfolio.type === 'WALLET' && !portfolio.walletConnection && (
        <div className="card border-purple-500/30 bg-purple-500/5 flex flex-col
                        items-center justify-center py-12 gap-4 text-center">
          <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center
                          justify-center text-2xl">
            👛
          </div>
          <div>
            <p className="text-white font-semibold mb-1">Connect your wallet</p>
            <p className="text-slate-400 text-sm max-w-sm">
              Enter your public blockchain address. No private key required.
              We only read your balances.
            </p>
          </div>
          <button
            onClick={() => setShowWalletModal(true)}
            className="btn-primary"
          >
            Connect Wallet
          </button>
        </div>
      )}

      {/* ─── Stats (si connecté) ─────────────────────── */}
      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Value"
              value={formatCurrency(analytics.totalValue)}
            />
            <StatCard
              label="Total P&L"
              value={formatCurrency(Math.abs(analytics.totalPnl))}
              sub={`${formatPercent(analytics.totalRoi)} ROI`}
              pnlValue={analytics.totalPnl}
            />
            <StatCard
              label="Unrealized P&L"
              value={formatCurrency(Math.abs(analytics.totalUnrealizedPnl))}
              pnlValue={analytics.totalUnrealizedPnl}
            />
            <StatCard
              label="Realized P&L"
              value={formatCurrency(Math.abs(analytics.totalRealizedPnl))}
              pnlValue={analytics.totalRealizedPnl}
            />
          </div>

          {/* ─── Charts ───────────────────────────────── */}
          {analytics.assets.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="card lg:col-span-2">
                <h2 className="text-base font-semibold text-white mb-4">Performance (30d)</h2>
                <PortfolioChart data={analytics.performanceHistory} />
              </div>
              <div className="card">
                <h2 className="text-base font-semibold text-white mb-4">Allocation</h2>
                <AllocationChart assets={analytics.assets} />
              </div>
            </div>
          )}

          {/* ─── Assets ───────────────────────────────── */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Holdings</h2>
              <span className="text-xs text-slate-500">{analytics.assets.length} assets</span>
            </div>

            {analytics.assets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
                <p className="text-sm">No assets yet</p>
                {portfolio.type === 'MANUAL' && (
                  <button
                    onClick={() => setShowTransactionModal(true)}
                    className="btn-primary text-sm mt-2"
                  >
                    + Add first transaction
                  </button>
                )}
                {portfolio.type === 'EXCHANGE' && portfolio.exchangeConnection && (
                  <button onClick={handleSync} className="btn-secondary text-sm mt-2">
                    🔄 Sync now
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex gap-4 py-2 px-2 -mx-2 border-b border-[#2D3748]
                                text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <span className="flex-1">Asset</span>
                  <span className="text-right hidden sm:block w-28">Price</span>
                  <span className="text-right w-28">Holdings</span>
                  <span className="text-right w-28 hidden md:block">P&L</span>
                </div>
                {analytics.assets.map((asset) => (
                  <AssetRow key={asset.assetId} asset={asset} />
                ))}
              </>
            )}
          </div>
        </>
      )}

      {/* ─── Modals ───────────────────────────────────── */}
      {showExchangeModal && (
        <ConnectExchangeModal
          portfolioId={id}
          onClose={() => setShowExchangeModal(false)}
          onSuccess={() => {
            setShowExchangeModal(false)
            fetchPortfolios()
            fetchPortfolioAnalytics(id)
          }}
        />
      )}
      {showWalletModal && (
        <ConnectWalletModal
          portfolioId={id}
          onClose={() => setShowWalletModal(false)}
          onSuccess={() => {
            setShowWalletModal(false)
            fetchPortfolios()
          }}
        />
      )}
      {showTransactionModal && (
        <AddTransactionModal
          portfolioId={id}
          onClose={() => setShowTransactionModal(false)}
          onSuccess={() => {
            setShowTransactionModal(false)
            fetchPortfolioAnalytics(id)
          }}
        />
      )}
    </div>
  )
}
