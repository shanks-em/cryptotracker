'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolio.store'

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#F97316',
]

export default function NewPortfolioPage() {
  const router            = useRouter()
  const { createPortfolio } = usePortfolioStore()

  const [form, setForm] = useState({
    name:        '',
    type:        'MANUAL' as 'MANUAL' | 'EXCHANGE' | 'WALLET',
    description: '',
    color:       '#3B82F6',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError]         = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const portfolio = await createPortfolio(form)
      router.push(`/portfolio/${portfolio.id}`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setError(msg ?? 'Failed to create portfolio')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-lg">
      <div className="mb-6">
        <Link href="/portfolio" className="text-sm text-slate-400 hover:text-slate-200">
          ← Back to portfolios
        </Link>
        <h1 className="text-2xl font-bold text-white mt-3">New portfolio</h1>
      </div>

      <div className="card">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400
                          rounded-lg px-4 py-3 text-sm mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Nom */}
          <div>
            <label className="label">Portfolio name *</label>
            <input
              type="text"
              className="input"
              placeholder="My Bitcoin portfolio"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          {/* Type */}
          <div>
            <label className="label">Type *</label>
            <select
              className="select"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })}
            >
              <option value="MANUAL">Manual — Enter transactions manually</option>
              <option value="EXCHANGE">Exchange — Connect via API (read-only)</option>
              <option value="WALLET">Wallet — Track a blockchain address</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="label">Description (optional)</label>
            <input
              type="text"
              className="input"
              placeholder="Short description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={200}
            />
          </div>

          {/* Couleur */}
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`w-8 h-8 rounded-full transition-all duration-150 ${
                    form.color === c
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1C2333] scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                  onClick={() => setForm({ ...form, color: c })}
                />
              ))}
            </div>
          </div>

          {/* Info selon le type */}
          {form.type === 'EXCHANGE' && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-3">
              <p className="text-yellow-400 text-sm font-medium mb-1">Exchange portfolio</p>
              <p className="text-yellow-400/70 text-xs">
                After creation, you&apos;ll be able to connect your exchange API keys.
                Only read-only permissions are required. Keys are encrypted with AES-256.
              </p>
            </div>
          )}

          {form.type === 'WALLET' && (
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg px-4 py-3">
              <p className="text-purple-400 text-sm font-medium mb-1">Wallet portfolio</p>
              <p className="text-purple-400/70 text-xs">
                After creation, you&apos;ll be able to add your public blockchain address.
                Private keys are never required or stored.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Link href="/portfolio" className="btn-secondary flex-1 text-center">
              Cancel
            </Link>
            <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create portfolio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
