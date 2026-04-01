'use client'

import { useState, useEffect, useRef } from 'react'
import { transactionApi, priceApi } from '@/lib/api-client'
import type { CoinGeckoSearchResult } from '@/types'

interface Props {
  portfolioId: string
  onClose:     () => void
  onSuccess:   () => void
}

const TX_TYPES = [
  { value: 'BUY',          label: 'Buy'          },
  { value: 'SELL',         label: 'Sell'         },
  { value: 'TRANSFER_IN',  label: 'Transfer In'  },
  { value: 'TRANSFER_OUT', label: 'Transfer Out' },
  { value: 'REWARD',       label: 'Reward'       },
]

export function AddTransactionModal({ portfolioId, onClose, onSuccess }: Props) {
  const [form, setForm] = useState({
    type:       'BUY',
    quantity:   '',
    priceUsd:   '',
    feeUsd:     '',
    notes:      '',
    executedAt: new Date().toISOString().slice(0, 16),
  })

  const [query,         setQuery]         = useState('')
  const [searchResults, setSearchResults] = useState<CoinGeckoSearchResult[]>([])
  const [selectedAsset, setSelectedAsset] = useState<CoinGeckoSearchResult | null>(null)
  const [isSearching,   setIsSearching]   = useState(false)
  const [isLoading,     setIsLoading]     = useState(false)
  const [error,         setError]         = useState('')
  const searchTimeout = useRef<NodeJS.Timeout>()

  // Recherche avec debounce 400ms
  useEffect(() => {
    if (query.length < 2) { setSearchResults([]); return }
    clearTimeout(searchTimeout.current)
    setIsSearching(true)
    searchTimeout.current = setTimeout(async () => {
      try {
        const results = await priceApi.search(query)
        setSearchResults((results as CoinGeckoSearchResult[]).slice(0, 6))
      } catch {
        setSearchResults([])
      } finally {
        setIsSearching(false)
      }
    }, 400)
  }, [query])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAsset) { setError('Please select an asset'); return }
    setError('')
    setIsLoading(true)
    try {
      await transactionApi.create({
        portfolioId,
        assetId:    selectedAsset.id,
        type:       form.type as 'BUY',
        quantity:   parseFloat(form.quantity),
        priceUsd:   parseFloat(form.priceUsd),
        feeUsd:     form.feeUsd ? parseFloat(form.feeUsd) : undefined,
        notes:      form.notes  || undefined,
        executedAt: new Date(form.executedAt).toISOString(),
      })
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setError(msg ?? 'Failed to add transaction')
    } finally {
      setIsLoading(false)
    }
  }

  const totalValue = parseFloat(form.quantity) * parseFloat(form.priceUsd) || 0

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      <div className="bg-[#1C2333] border border-[#2D3748] rounded-xl w-full max-w-lg p-6
                      max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Add Transaction</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl leading-none">
            ×
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400
                          rounded-lg px-4 py-3 text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Type de transaction */}
          <div className="flex gap-2">
            {TX_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setForm({ ...form, type: t.value })}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors
                  ${form.type === t.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#161B27] text-slate-400 hover:text-slate-200 border border-[#2D3748]'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Recherche d'asset */}
          <div className="relative">
            <label className="label">Asset</label>
            {selectedAsset ? (
              <div className="flex items-center gap-3 bg-[#161B27] border border-blue-500/50
                              rounded-lg px-3 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selectedAsset.thumb} alt="" className="w-6 h-6 rounded-full" />
                <span className="text-sm font-medium text-slate-200">
                  {selectedAsset.symbol.toUpperCase()}
                </span>
                <span className="text-sm text-slate-400">{selectedAsset.name}</span>
                <button
                  type="button"
                  onClick={() => { setSelectedAsset(null); setQuery('') }}
                  className="ml-auto text-slate-500 hover:text-slate-300"
                >
                  ×
                </button>
              </div>
            ) : (
              <input
                type="text"
                className="input"
                placeholder="Search Bitcoin, ETH, BNB..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}

            {/* Dropdown résultats */}
            {!selectedAsset && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#1C2333]
                              border border-[#2D3748] rounded-lg overflow-hidden z-10 shadow-xl">
                {searchResults.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedAsset(r)
                      setQuery('')
                      setSearchResults([])
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2.5
                               hover:bg-[#232D42] transition-colors text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.thumb} alt="" className="w-6 h-6 rounded-full" />
                    <span className="text-sm font-medium text-slate-200">
                      {r.symbol.toUpperCase()}
                    </span>
                    <span className="text-sm text-slate-400">{r.name}</span>
                  </button>
                ))}
              </div>
            )}

            {isSearching && (
              <p className="text-xs text-slate-500 mt-1">Searching...</p>
            )}
          </div>

          {/* Quantité + Prix */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Quantity</label>
              <input
                type="number"
                className="input"
                placeholder="0.00"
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
                placeholder="0.00"
                step="any"
                min="0"
                value={form.priceUsd}
                onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
                required
              />
            </div>
          </div>

          {/* Total calculé */}
          {totalValue > 0 && (
            <div className="bg-[#161B27] rounded-lg px-3 py-2 flex justify-between">
              <span className="text-xs text-slate-500">Total value</span>
              <span className="text-sm font-medium text-slate-200">
                ${totalValue.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          )}

          {/* Fee + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Fee USD (optional)</label>
              <input
                type="number"
                className="input"
                placeholder="0.00"
                step="any"
                min="0"
                value={form.feeUsd}
                onChange={(e) => setForm({ ...form, feeUsd: e.target.value })}
              />
            </div>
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
          </div>

          {/* Notes */}
          <div>
            <label className="label">Notes (optional)</label>
            <input
              type="text"
              className="input"
              placeholder="Optional note..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
              {isLoading ? 'Adding...' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
