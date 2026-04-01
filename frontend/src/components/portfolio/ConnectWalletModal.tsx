'use client'

import { useState } from 'react'
import { portfolioApi } from '@/lib/api-client'

interface Props {
  portfolioId: string
  onClose:     () => void
  onSuccess:   () => void
}

const NETWORKS = [
  { value: 'ETHEREUM', label: 'Ethereum (ETH)',  placeholder: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e' },
  { value: 'BSC',      label: 'BNB Chain (BSC)', placeholder: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e' },
  { value: 'POLYGON',  label: 'Polygon (MATIC)', placeholder: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e' },
  { value: 'SOLANA',   label: 'Solana (SOL)',    placeholder: 'DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKH' },
  { value: 'BITCOIN',  label: 'Bitcoin (BTC)',   placeholder: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq' },
]

export function ConnectWalletModal({ portfolioId, onClose, onSuccess }: Props) {
  const [form, setForm] = useState({
    network: 'ETHEREUM',
    address: '',
    label:   '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError]         = useState('')

  const selectedNetwork = NETWORKS.find((n) => n.value === form.network)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await portfolioApi.addWallet(portfolioId, form)
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setError(msg ?? 'Failed to connect wallet. Check the address.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      <div className="bg-[#1C2333] border border-[#2D3748] rounded-xl w-full max-w-md p-6">

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Connect Wallet</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl">
            ×
          </button>
        </div>

        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg px-4 py-3 mb-5">
          <p className="text-purple-400 text-xs font-medium mb-1">👛 Public address only</p>
          <p className="text-purple-400/70 text-xs">
            We only need your <strong>public address</strong> to read your balances.
            Your private key is never required or stored.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400
                          rounded-lg px-4 py-3 text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Network</label>
            <select
              className="select"
              value={form.network}
              onChange={(e) => setForm({ ...form, network: e.target.value, address: '' })}
            >
              {NETWORKS.map((n) => (
                <option key={n.value} value={n.value}>{n.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Public Address</label>
            <input
              type="text"
              className="input font-mono text-xs"
              placeholder={selectedNetwork?.placeholder}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value.trim() })}
              required
            />
          </div>

          <div>
            <label className="label">Label (optional)</label>
            <input
              type="text"
              className="input"
              placeholder="My cold wallet, DeFi wallet..."
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
              {isLoading ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
