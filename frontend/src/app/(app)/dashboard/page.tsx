'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolio.store'
import { PortfolioChart }    from '@/components/charts/PortfolioChart'
import { AllocationChart }   from '@/components/charts/AllocationChart'
import { StatCard }          from '@/components/ui/StatCard'
import { CardSkeleton }      from '@/components/ui/Skeleton'
import {
  formatCurrency, formatPercent, pnlColor,
} from '@/lib/formatters'
import type { AssetAnalytics } from '@/types'

// ─── Asset Row ────────────────────────────────────────────────
function AssetRow({ asset }: { asset: AssetAnalytics }) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-[#2D3748] last:border-0
                    hover:bg-[#1C2333]/50 px-2 -mx-2 rounded-lg transition-colors">
      {/* Logo + Nom */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {asset.iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.iconUrl} alt={asset.symbol} className="w-8 h-8 rounded-full" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-blue-600/20
                          flex items-center justify-center
                          text-blue-400 text-xs font-bold shrink-0">
            {asset.symbol.slice(0, 2)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-200">{asset.symbol}</p>
          <p className="text-xs text-slate-500 truncate">{asset.name}</p>
        </div>
      </div>

      {/* Prix actuel */}
      <div className="text-right hidden sm:block">
        <p className="text-sm text-slate-300">{formatCurrency(asset.currentPrice)}</p>
        <p className={`text-xs ${pnlColor(asset.unrealizedPnlPercent)}`}>
          {formatPercent(asset.unrealizedPnlPercent)}
        </p>
      </div>

      {/* Valeur */}
      <div className="text-right w-28">
        <p className="text-sm font-medium text-slate-200">{formatCurrency(asset.currentValue)}</p>
        <p className={`text-xs ${pnlColor(asset.unrealizedPnl)}`}>
          {formatCurrency(asset.unrealizedPnl)}
        </p>
      </div>

      {/* Allocation */}
      <div className="text-right w-14 hidden md:block">
        <p className="text-xs text-slate-400">{asset.allocation.toFixed(1)}%</p>
        <div className="w-full h-1 bg-[#2D3748] rounded-full mt-1.5">
          <div
            className="h-1 bg-blue-500 rounded-full"
            style={{ width: `${Math.min(asset.allocation, 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

// ─── Dashboard ────────────────────────────────────────────────
export default function DashboardPage() {
  const {
    globalAnalytics,
    portfolios,
    fetchGlobalAnalytics,
    fetchPortfolios,
  } = usePortfolioStore()

  useEffect(() => {
    fetchPortfolios()
    fetchGlobalAnalytics()
  }, [fetchPortfolios, fetchGlobalAnalytics])

  // ─── Loading state ─────────────────────────────────────────
  if (!globalAnalytics) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-7 w-32 bg-[#1C2333] rounded animate-pulse" />
            <div className="h-4 w-48 bg-[#1C2333] rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  // ─── Pas de portfolio créé ─────────────────────────────────
  if (portfolios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <div className="w-16 h-16 rounded-full bg-blue-600/10 flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2
                 m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-white">No portfolio yet</h2>
        <p className="text-slate-400 max-w-sm text-sm">
          Create your first portfolio to start tracking your crypto assets
        </p>
        <Link href="/portfolio/new" className="btn-primary mt-2">
          Create portfolio
        </Link>
      </div>
    )
  }

  // ─── Agrège tous les assets de tous les portfolios ─────────
  const allAssets = globalAnalytics.portfolios.flatMap((p) => p.assets)

  const bySymbol = allAssets.reduce<Record<string, AssetAnalytics>>((acc, a) => {
    if (!acc[a.symbol]) {
      acc[a.symbol] = { ...a }
    } else {
      acc[a.symbol].currentValue  += a.currentValue
      acc[a.symbol].unrealizedPnl += a.unrealizedPnl
      acc[a.symbol].realizedPnl   += a.realizedPnl
      acc[a.symbol].quantity      += a.quantity
    }
    return acc
  }, {})

  const topAssets = Object.values(bySymbol)
    .sort((a, b) => b.currentValue - a.currentValue)
    .slice(0, 10)

  // Performance history du premier portfolio (simplifié)
  const perfHistory = globalAnalytics.portfolios[0]?.performanceHistory ?? []

  const isPnlPos = globalAnalytics.totalPnl >= 0

  return (
    <div className="space-y-6">

      {/* ─── Header ──────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Overview of all your portfolios
          </p>
        </div>
        <Link href="/portfolio/new" className="btn-secondary text-sm">
          + New portfolio
        </Link>
      </div>

      {/* ─── Stats Cards ─────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Value"
          value={formatCurrency(globalAnalytics.totalValue)}
          sub={`Invested: ${formatCurrency(globalAnalytics.totalCostBasis)}`}
        />
        <StatCard
          label="Total P&L"
          value={formatCurrency(Math.abs(globalAnalytics.totalPnl))}
          sub={`${isPnlPos ? '+' : ''}${formatPercent(globalAnalytics.totalRoi)} ROI`}
          pnlValue={globalAnalytics.totalPnl}
        />
        <StatCard
          label="Unrealized P&L"
          value={formatCurrency(Math.abs(globalAnalytics.totalUnrealizedPnl))}
          sub={isPnlPos ? 'Profit' : 'Loss'}
          pnlValue={globalAnalytics.totalUnrealizedPnl}
        />
        <StatCard
          label="Realized P&L"
          value={formatCurrency(Math.abs(globalAnalytics.totalRealizedPnl))}
          pnlValue={globalAnalytics.totalRealizedPnl}
        />
      </div>

      {/* ─── Charts Row ──────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Chart — 2/3 de la largeur */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Performance (30d)</h2>
          </div>
          <PortfolioChart data={perfHistory} />
        </div>

        {/* Allocation Chart — 1/3 de la largeur */}
        <div className="card">
          <h2 className="text-base font-semibold text-white mb-4">Allocation</h2>
          <AllocationChart assets={topAssets} />
        </div>
      </div>

      {/* ─── Assets Table ────────────────────────────────── */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Assets</h2>
          <span className="text-xs text-slate-500">{topAssets.length} assets</span>
        </div>

        {/* En-tête */}
        <div className="flex items-center gap-4 py-2 px-2 -mx-2 border-b border-[#2D3748]
                        text-xs font-medium text-slate-500 uppercase tracking-wider">
          <span className="flex-1">Asset</span>
          <span className="text-right hidden sm:block w-24">Price</span>
          <span className="text-right w-28">Value / P&L</span>
          <span className="text-right w-14 hidden md:block">Share</span>
        </div>

        {/* Rows */}
        <div>
          {topAssets.map((asset) => (
            <AssetRow key={asset.assetId} asset={asset} />
          ))}
        </div>
      </div>

      {/* ─── Portfolios Quick View ────────────────────────── */}
      {globalAnalytics.portfolios.length > 1 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Portfolios</h2>
            <Link href="/portfolio" className="text-sm text-blue-400 hover:text-blue-300">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {globalAnalytics.portfolios.map((p) => (
              <Link
                key={p.portfolioId}
                href={`/portfolio/${p.portfolioId}`}
                className="bg-[#161B27] border border-[#2D3748] rounded-lg p-4
                           hover:border-blue-600/30 transition-colors"
              >
                <p className="text-sm font-medium text-slate-200 mb-2">{p.name}</p>
                <p className="text-lg font-bold text-white">
                  {formatCurrency(p.totalValue)}
                </p>
                <p className={`text-xs mt-1 ${pnlColor(p.totalPnl)}`}>
                  {formatCurrency(p.totalPnl)} ({formatPercent(p.totalRoi)})
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
