'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolio.store'
import { transactionApi, priceApi } from '@/lib/api-client'
import { PortfolioChart }  from '@/components/charts/PortfolioChart'
import { AllocationChart } from '@/components/charts/AllocationChart'
import { StatCard }        from '@/components/ui/StatCard'
import {
  formatCurrency, formatPercent, formatQuantity,
  formatDateTime, pnlColor,
} from '@/lib/formatters'
import type { AssetAnalytics, CoinGeckoSearchResult } from '@/types'

// ─── Modal : Ajouter une transaction ─────────────────────────
function AddTransactionModal({
  portfolioId,
  onClose,
  onSuccess,
}: {
  portfolioId: string
  onClose:     () => void
  onSuccess:   () => void
}) {
  const [step, setStep]         = useState<'search' | 'form'>('search')
  const [query, setQuery]       = useState('')
  const [results, setResults]   = useState<CoinGeckoSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<{ id: string; symbol: string; name: string } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError]       = useState('')

  const [form, setForm] = useState({
    type:       'BUY',
    quantity:   '',
    priceUsd:   '',
    feeUsd:     '',
    notes:      '',
    executedAt: new Date().toISOString().slice(0, 16),
  })

  // Recherche d'asset avec debounce
  useEffect(() => {
    if (query.length < 2) { setResults([]); return }
    const t = setTimeout(async () => {
      setSearching(true)
      try {
        const data = await priceApi.search(query)
        setResults(data.slice(0, 8))
      } catch { setResults([]) }
      finally  { setSearching(false) }
    }, 400)
    return () => clearTimeout(t)
  }, [query])

  const handleSelectAsset = (asset: CoinGeckoSearchResult) => {
    setSelectedAsset({ id: asset.id, symbol: asset.symbol.toUpperCase(), name: asset.name })
    setStep('form')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAsset) return
    setError('')
    setIsLoading(true)

    try {
      // Récupère ou crée l'asset en base via le prix
      const assetData = await priceApi.getCurrent(selectedAsset.id)

      await transactionApi.create({
        portfolioId,
        assetId:    assetData.id ?? selectedAsset.id,
        type:       form.type,
        quantity:   parseFloat(form.quantity),
        priceUsd:   parseFloat(form.priceUsd),
        feeUsd:     form.feeUsd ? parseFloat(form.feeUsd) : 0,
        notes:      form.notes || undefined,
        executedAt: new Date(form.executedAt).toISOString(),
      })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setError(msg ?? 'Failed to add transaction')
    } finally {
      setIsLoading(false)
    }
  }

  const TX_TYPES = ['BUY', 'SELL', 'TRANSFER_IN', 'TRANSFER_OUT', 'REWARD', 'FEE']

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50
                    flex items-center justify-center p-4">
      <div className="bg-[#1C2333] border border-[#2D3748] rounded-xl w-full max-w-md
                      shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4
                        border-b border-[#2D3748]">
          <h2 className="text-base font-semibold text-white">
            {step === 'search' ? 'Search asset' : `Add transaction — ${selectedAsset?.symbol}`}
          </h2>
          <button onClick={onClose}
                  className="text-slate-400 hover:text-white transition-colors text-xl leading-none">
            ✕
          </button>
        </div>

        <div className="px-6 py-5">

          {/* ── Step 1 : Recherche ─────────────────────────── */}
          {step === 'search' && (
            <div className="space-y-3">
              <input
                type="text"
                className="input"
                placeholder="Search Bitcoin, ETH, SOL..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              {searching && (
                <p className="text-slate-500 text-sm text-center py-2">Searching...</p>
              )}
              {results.length > 0 && (
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {results.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleSelectAsset(r)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                                 hover:bg-[#232D42] transition-colors text-left"
                    >
                      {r.thumb && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.thumb} alt={r.symbol} className="w-7 h-7 rounded-full" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-slate-200">
                          {r.symbol.toUpperCase()}
                        </p>
                        <p className="text-xs text-slate-500">{r.name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {query.length >= 2 && !searching && results.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-4">No results found</p>
              )}
            </div>
          )}

          {/* ── Step 2 : Formulaire ────────────────────────── */}
          {step === 'form' && selectedAsset && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400
                                rounded-lg px-3 py-2 text-sm">
                  {error}
                </div>
              )}

              {/* Type */}
              <div>
                <label className="label">Type</label>
                <select
                  className="select"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  {TX_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Quantity + Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Quantity</label>
                  <input
                    type="number"
                    className="input"
                    placeholder="0.5"
                    step="any"
                    min="0"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">Price (USD)</label>
                  <input
                    type="number"
                    className="input"
                    placeholder="45000"
                    step="any"
                    min="0"
                    value={form.priceUsd}
                    onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Fee */}
              <div>
                <label className="label">Fee (USD) — optional</label>
                <input
                  type="number"
                  className="input"
                  placeholder="0"
                  step="any"
                  min="0"
                  value={form.feeUsd}
                  onChange={(e) => setForm({ ...form, feeUsd: e.target.value })}
                />
              </div>

              {/* Date */}
              <div>
                <label className="label">Date & Time</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={form.executedAt}
                  onChange={(e) => setForm({ ...form, executedAt: e.target.value })}
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className="label">Notes — optional</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Optional note..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              {/* Total preview */}
              {form.quantity && form.priceUsd && (
                <div className="bg-[#161B27] rounded-lg px-4 py-3 flex justify-between">
                  <span className="text-slate-400 text-sm">Total</span>
                  <span className="text-white font-semibold text-sm">
                    {formatCurrency(parseFloat(form.quantity) * parseFloat(form.priceUsd))}
                  </span>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('search')}
                  className="btn-secondary flex-1"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={isLoading}
                >
                  {isLoading ? 'Adding...' : 'Add transaction'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Asset Row dans le tableau de positions ───────────────────
function PositionRow({ asset }: { asset: AssetAnalytics }) {
  return (
    <div className="flex items-center gap-4 py-3 px-2 -mx-2 border-b border-[#2D3748]
                    last:border-0 hover:bg-[#1C2333]/50 rounded-lg transition-colors">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {asset.iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.iconUrl} alt={asset.symbol} className="w-8 h-8 rounded-full" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center
                          text-blue-400 text-xs font-bold shrink-0">
            {asset.symbol.slice(0, 2)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-200">{asset.symbol}</p>
          <p className="text-xs text-slate-500">{formatQuantity(asset.quantity)} held</p>
        </div>
      </div>

      <div className="text-right hidden sm:block w-28">
        <p className="text-sm text-slate-300">{formatCurrency(asset.currentPrice)}</p>
        <p className={`text-xs ${pnlColor(asset.unrealizedPnlPercent)}`}>
          {formatPercent(asset.unrealizedPnlPercent)}
        </p>
      </div>

      <div className="text-right w-28">
        <p className="text-sm font-medium text-white">{formatCurrency(asset.currentValue)}</p>
        <p className={`text-xs ${pnlColor(asset.unrealizedPnl)}`}>
          {formatCurrency(asset.unrealizedPnl)}
        </p>
      </div>

      <div className="text-right w-24 hidden md:block">
        <p className="text-xs text-slate-400">{asset.allocation.toFixed(1)}%</p>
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

  const [showAddTx,    setShowAddTx]    = useState(false)
  const [isDeleting,   setIsDeleting]   = useState(false)
  const [showConfirm,  setShowConfirm]  = useState(false)

  const portfolio = portfolios.find((p) => p.id === id)
  const analytics = portfolioAnalytics[id]

  useEffect(() => {
    fetchPortfolios()
    fetchPortfolioAnalytics(id)
  }, [id, fetchPortfolios, fetchPortfolioAnalytics])

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deletePortfolio(id)
      router.push('/portfolio')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSync = async () => {
    await syncPortfolio(id)
  }

  const handleTxSuccess = () => {
    fetchPortfolioAnalytics(id)
  }

  // ── Loading ─────────────────────────────────────────────────
  if (!portfolio) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-[#1C2333] rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-24 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const TYPE_COLORS: Record<string, string> = {
    MANUAL:   'bg-blue-500/10 text-blue-400',
    EXCHANGE: 'bg-yellow-500/10 text-yellow-400',
    WALLET:   'bg-purple-500/10 text-purple-400',
  }

  return (
    <>
      {/* Modal ajout transaction */}
      {showAddTx && (
        <AddTransactionModal
          portfolioId={id}
          onClose={() => setShowAddTx(false)}
          onSuccess={handleTxSuccess}
        />
      )}

      {/* Modal confirmation suppression */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50
                        flex items-center justify-center p-4">
          <div className="bg-[#1C2333] border border-[#2D3748] rounded-xl
                          w-full max-w-sm p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-white mb-2">
              Delete portfolio?
            </h3>
            <p className="text-slate-400 text-sm mb-6">
              This will permanently delete <strong className="text-white">{portfolio.name}</strong> and
              all its transactions. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="btn-danger flex-1"
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">

        {/* ── Header ──────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/portfolio"
                    className="text-slate-500 hover:text-slate-300 text-sm transition-colors">
                Portfolios
              </Link>
              <span className="text-slate-600">/</span>
              <span className="text-slate-300 text-sm">{portfolio.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full"
                   style={{ backgroundColor: portfolio.color }} />
              <h1 className="text-2xl font-bold text-white">{portfolio.name}</h1>
              <span className={`badge ${TYPE_COLORS[portfolio.type]}`}>
                {portfolio.type}
              </span>
            </div>
            {portfolio.description && (
              <p className="text-slate-400 text-sm mt-1">{portfolio.description}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {portfolio.type === 'EXCHANGE' && (
              <button
                onClick={handleSync}
                disabled={isSyncing}
                className="btn-secondary text-sm"
              >
                {isSyncing ? 'Syncing...' : '↻ Sync'}
              </button>
            )}
            {portfolio.type === 'MANUAL' && (
              <button
                onClick={() => setShowAddTx(true)}
                className="btn-primary text-sm"
              >
                + Add transaction
              </button>
            )}
            <button
              onClick={() => setShowConfirm(true)}
              className="btn-danger text-sm"
            >
              Delete
            </button>
          </div>
        </div>

        {/* ── Stats Cards ─────────────────────────────────── */}
        {analytics ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Value"
              value={formatCurrency(analytics.totalValue)}
              sub={`Invested: ${formatCurrency(analytics.totalCostBasis)}`}
            />
            <StatCard
              label="Total P&L"
              value={formatCurrency(Math.abs(analytics.totalPnl))}
              sub={`${formatPercent(analytics.totalRoi)} ROI`}
              pnlValue={analytics.totalPnl}
            />
            <StatCard
              label="Unrealized"
              value={formatCurrency(Math.abs(analytics.totalUnrealizedPnl))}
              pnlValue={analytics.totalUnrealizedPnl}
            />
            <StatCard
              label="Realized"
              value={formatCurrency(Math.abs(analytics.totalRealizedPnl))}
              pnlValue={analytics.totalRealizedPnl}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-24 animate-pulse bg-[#1C2333]" />
            ))}
          </div>
        )}

        {/* ── Charts ──────────────────────────────────────── */}
        {analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
              <h2 className="text-base font-semibold text-white mb-4">
                Performance (30d)
              </h2>
              <PortfolioChart data={analytics.performanceHistory.map((p) => ({
                ...p,
                date: typeof p.date === 'string' ? p.date : p.date.toISOString(),
              }))} />
            </div>
            <div className="card">
              <h2 className="text-base font-semibold text-white mb-4">Allocation</h2>
              <AllocationChart assets={analytics.assets} />
            </div>
          </div>
        )}

        {/* ── Positions ───────────────────────────────────── */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Positions</h2>
            {portfolio.type === 'MANUAL' && (
              <button
                onClick={() => setShowAddTx(true)}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                + Add transaction
              </button>
            )}
          </div>

          {!analytics || analytics.assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
              <p className="text-slate-400 text-sm">No positions yet</p>
              {portfolio.type === 'MANUAL' && (
                <button
                  onClick={() => setShowAddTx(true)}
                  className="btn-primary text-sm"
                >
                  Add your first transaction
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center gap-4 py-2 px-2 -mx-2 border-b border-[#2D3748]
                              text-xs font-medium text-slate-500 uppercase tracking-wider">
                <span className="flex-1">Asset</span>
                <span className="text-right hidden sm:block w-28">Price</span>
                <span className="text-right w-28">Value / P&L</span>
                <span className="text-right w-24 hidden md:block">Share</span>
              </div>
              {analytics.assets.map((asset) => (
                <PositionRow key={asset.assetId} asset={asset} />
              ))}
            </>
          )}
        </div>

        {/* ── Exchange Connection Info ─────────────────────── */}
        {portfolio.exchangeConnection && (
          <div className="card">
            <h2 className="text-base font-semibold text-white mb-4">
              Exchange Connection
            </h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 font-medium">
                  {portfolio.exchangeConnection.exchange}
                </p>
                <p className="text-slate-500 text-sm mt-0.5">
                  {portfolio.exchangeConnection.lastSyncAt
                    ? `Last sync: ${formatDateTime(portfolio.exchangeConnection.lastSyncAt)}`
                    : 'Never synced'}
                </p>
                {portfolio.exchangeConnection.syncError && (
                  <p className="text-red-400 text-xs mt-1">
                    Error: {portfolio.exchangeConnection.syncError}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${
                  portfolio.exchangeConnection.isActive
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-red-500/10 text-red-400'
                }`}>
                  {portfolio.exchangeConnection.isActive ? 'Active' : 'Inactive'}
                </span>
                <button
                  onClick={handleSync}
                  disabled={isSyncing}
                  className="btn-secondary text-sm"
                >
                  {isSyncing ? 'Syncing...' : '↻ Sync now'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  )
}
```

---

Crée le fichier à ce chemin exact :
```
frontend/src/app/(app)/portfolio/[id]/page.tsx
