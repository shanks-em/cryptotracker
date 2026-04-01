'use client'

import { useEffect, useState } from 'react'
import { usePortfolioStore } from '@/store/portfolio.store'
import { transactionApi } from '@/lib/api-client'
import {
  formatCurrency, formatDateTime, formatQuantity, pnlColor,
} from '@/lib/formatters'
import type { Transaction, PaginatedResponse } from '@/types'
import { TableRowSkeleton } from '@/components/ui/Skeleton'

const TX_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  BUY:          { label: 'Buy',          color: 'bg-emerald-500/10 text-emerald-400' },
  SELL:         { label: 'Sell',         color: 'bg-red-500/10 text-red-400'         },
  TRANSFER_IN:  { label: 'Transfer In',  color: 'bg-blue-500/10 text-blue-400'       },
  TRANSFER_OUT: { label: 'Transfer Out', color: 'bg-orange-500/10 text-orange-400'   },
  REWARD:       { label: 'Reward',       color: 'bg-purple-500/10 text-purple-400'   },
  FEE:          { label: 'Fee',          color: 'bg-slate-500/10 text-slate-400'     },
}

export default function TransactionsPage() {
  const { portfolios, fetchPortfolios } = usePortfolioStore()

  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>('')
  const [result, setResult] = useState<PaginatedResponse<Transaction> | null>(null)
  const [page, setPage]     = useState(1)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => { fetchPortfolios() }, [fetchPortfolios])

  useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolioId) {
      setSelectedPortfolioId(portfolios[0].id)
    }
  }, [portfolios, selectedPortfolioId])

  useEffect(() => {
    if (!selectedPortfolioId) return
    setIsLoading(true)
    transactionApi.getByPortfolio(selectedPortfolioId, page)
      .then(setResult)
      .finally(() => setIsLoading(false))
  }, [selectedPortfolioId, page])

  const transactions = result?.data ?? []
  const meta         = result?.meta

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Transactions</h1>

        {/* Sélecteur de portfolio */}
        {portfolios.length > 1 && (
          <select
            className="select w-auto"
            value={selectedPortfolioId}
            onChange={(e) => { setSelectedPortfolioId(e.target.value); setPage(1) }}
          >
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>

      <div className="card">
        {/* Table header */}
        <div className="flex gap-4 py-2 px-2 border-b border-[#2D3748]
                        text-xs font-medium text-slate-500 uppercase tracking-wider">
          <span className="flex-1">Asset</span>
          <span className="w-24">Type</span>
          <span className="text-right w-28">Quantity</span>
          <span className="text-right w-28">Price</span>
          <span className="text-right w-28">Total</span>
          <span className="text-right w-36 hidden lg:block">Date</span>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div>
            {[...Array(8)].map((_, i) => <TableRowSkeleton key={i} />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-slate-500">
            <p className="text-sm">No transactions yet</p>
            <p className="text-xs">Add transactions from the portfolio detail view</p>
          </div>
        ) : (
          <div>
            {transactions.map((tx) => {
              const typeInfo = TX_TYPE_LABELS[tx.type] ?? { label: tx.type, color: 'text-slate-400' }

              return (
                <div
                  key={tx.id}
                  className="flex items-center gap-4 py-3 px-2 -mx-2 border-b border-[#2D3748]
                             last:border-0 hover:bg-[#1C2333]/50 rounded-lg transition-colors"
                >
                  {/* Asset */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {tx.asset.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={tx.asset.iconUrl} alt={tx.asset.symbol}
                           className="w-7 h-7 rounded-full" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-blue-600/20
                                      flex items-center justify-center
                                      text-blue-400 text-xs font-bold shrink-0">
                        {tx.asset.symbol.slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-200">{tx.asset.symbol}</p>
                      {tx.notes && (
                        <p className="text-xs text-slate-500 truncate">{tx.notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Type */}
                  <span className={`badge ${typeInfo.color} w-24 justify-center`}>
                    {typeInfo.label}
                  </span>

                  {/* Quantity */}
                  <span className="text-right w-28 text-sm text-slate-300 font-mono">
                    {formatQuantity(tx.quantity)}
                  </span>

                  {/* Price */}
                  <span className="text-right w-28 text-sm text-slate-400">
                    {formatCurrency(tx.priceUsd)}
                  </span>

                  {/* Total */}
                  <span className={`text-right w-28 text-sm font-medium
                    ${tx.type === 'BUY' || tx.type === 'REWARD' ? pnlColor(-1) : pnlColor(1)}`}>
                    {tx.type === 'SELL' ? '+' : ''}{formatCurrency(tx.totalValue)}
                  </span>

                  {/* Date */}
                  <span className="text-right w-36 text-xs text-slate-500 hidden lg:block">
                    {formatDateTime(tx.executedAt)}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#2D3748]">
            <p className="text-xs text-slate-500">
              {meta.total} transactions · Page {meta.page} of {meta.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                className="btn-secondary text-xs py-1.5 px-3"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                className="btn-secondary text-xs py-1.5 px-3"
                disabled={page === meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
