'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolio.store'
import { formatCurrency, formatPercent, pnlColor } from '@/lib/formatters'
import type { Portfolio } from '@/types'

function PortfolioCard({ portfolio }: { portfolio: Portfolio }) {
  const { portfolioAnalytics } = usePortfolioStore()
  const analytics = portfolioAnalytics[portfolio.id]

  const TYPE_LABELS = { MANUAL: 'Manual', EXCHANGE: 'Exchange', WALLET: 'Wallet' }
  const TYPE_COLORS = {
    MANUAL:   'bg-blue-500/10 text-blue-400',
    EXCHANGE: 'bg-yellow-500/10 text-yellow-400',
    WALLET:   'bg-purple-500/10 text-purple-400',
  }

  return (
    <Link
      href={`/portfolio/${portfolio.id}`}
      className="card hover:border-slate-600 transition-colors cursor-pointer block"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {/* Couleur du portfolio */}
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: portfolio.color }}
          />
          <h3 className="font-semibold text-white text-base">{portfolio.name}</h3>
        </div>
        <span className={`badge ${TYPE_COLORS[portfolio.type]}`}>
          {TYPE_LABELS[portfolio.type]}
        </span>
      </div>

      {portfolio.description && (
        <p className="text-xs text-slate-500 mb-3">{portfolio.description}</p>
      )}

      {/* Valeur et P&L */}
      {analytics ? (
        <>
          <p className="text-2xl font-bold text-white">
            {formatCurrency(analytics.totalValue)}
          </p>
          <p className={`text-sm mt-1 ${pnlColor(analytics.totalPnl)}`}>
            {formatCurrency(analytics.totalPnl)} ({formatPercent(analytics.totalRoi)} ROI)
          </p>
        </>
      ) : (
        <div className="space-y-2">
          <div className="h-7 w-32 bg-[#232D42] rounded animate-pulse" />
          <div className="h-4 w-24 bg-[#232D42] rounded animate-pulse" />
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-[#2D3748] flex gap-4 text-xs text-slate-500">
        <span>{portfolio._count?.assets ?? 0} assets</span>
        <span>{portfolio._count?.transactions ?? 0} transactions</span>
        {portfolio.exchangeConnection && (
          <span className="text-yellow-500">
            {portfolio.exchangeConnection.exchange}
            {portfolio.exchangeConnection.lastSyncAt && ' · synced'}
          </span>
        )}
      </div>
    </Link>
  )
}

export default function PortfolioListPage() {
  const { portfolios, fetchPortfolios, fetchPortfolioAnalytics, isLoading } = usePortfolioStore()

  useEffect(() => {
    fetchPortfolios().then(() => {
      // Charge les analytics de chaque portfolio
      portfolios.forEach((p) => fetchPortfolioAnalytics(p.id))
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    portfolios.forEach((p) => fetchPortfolioAnalytics(p.id))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portfolios.length])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Portfolios</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {portfolios.length} portfolio{portfolios.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link href="/portfolio/new" className="btn-primary">
          + New portfolio
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-44 animate-pulse bg-[#1C2333]" />
          ))}
        </div>
      ) : portfolios.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 gap-3 text-center">
          <p className="text-slate-400">No portfolios yet</p>
          <Link href="/portfolio/new" className="btn-primary">
            Create your first portfolio
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {portfolios.map((p) => (
            <PortfolioCard key={p.id} portfolio={p} />
          ))}
        </div>
      )}
    </div>
  )
}
