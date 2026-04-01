'use client'

import { useState } from 'react'
import { portfolioApi } from '@/lib/api-client'

interface Props {
  portfolioId: string
  onClose:     () => void
  onSuccess:   () => void
}

export function ConnectExchangeModal({ portfolioId, onClose, onSuccess }: Props) {
  const [form, setForm] = useState({
    exchange:   'BINANCE',
    apiKey:     '',
    apiSecret:  '',
    passphrase: '', // Requis uniquement pour KuCoin
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError]         = useState('')

  const needsPassphrase = form.exchange === 'KUCOIN'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (needsPassphrase && !form.passphrase) {
      setError('KuCoin requires a passphrase')
      return
    }

    setIsLoading(true)
    try {
      await portfolioApi.addExchange(portfolioId, {
        exchange:    form.exchange,
        apiKey:      form.apiKey,
        apiSecret:   form.apiSecret,
        passphrase:  needsPassphrase ? form.passphrase : undefined,
      })
      await portfolioApi.sync(portfolioId)
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setError(msg ?? 'Invalid credentials. Check your API key and secret.')
    } finally {
      setIsLoading(false)
    }
  }

  const GUIDES: Record<string, { steps: string[]; color: string }> = {
    BINANCE: {
      color: 'yellow',
      steps: [
        'Binance → Account → API Management',
        'Create API → Label "CryptoTracker"',
        'Enable Read Only permission ONLY',
        'Copy API Key and Secret',
      ],
    },
    KUCOIN: {
      color: 'green',
      steps: [
        'KuCoin → Account → API Management',
        'Create API → Name "CryptoTracker"',
        'Set a passphrase (remember it!)',
        'Permission: General (read only)',
        'Copy API Key, Secret AND Passphrase',
      ],
    },
    KRAKEN: {
      color: 'purple',
      steps: [
        'Kraken → Settings → API',
        'Add Key → Name "CryptoTracker"',
        'Permission: Query Funds only',
        'Copy API Key and Private Key',
      ],
    },
    COINBASE: {
      color: 'blue',
      steps: [
        'Coinbase → Settings → API',
        'New API Key → View only permissions',
        'Copy API Key and Secret',
      ],
    },
  }

  const guide = GUIDES[form.exchange]

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      <div className="bg-[#1C2333] border border-[#2D3748] rounded-xl w-full max-w-md p-6
                      max-h-[90vh] overflow-y-auto">

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Connect Exchange</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl leading-none">
            ×
          </button>
        </div>

        {/* Sécurité */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-3 mb-5">
          <p className="text-blue-400 text-xs font-medium mb-1">🔒 Read-only access only</p>
          <p className="text-blue-400/70 text-xs">
            Use API keys with <strong>read-only</strong> permissions only.
            Keys are encrypted with AES-256 before storage.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400
                          rounded-lg px-4 py-3 text-sm mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Exchange selector */}
          <div>
            <label className="label">Exchange</label>
            <select
              className="select"
              value={form.exchange}
              onChange={(e) => setForm({ ...form, exchange: e.target.value, passphrase: '' })}
            >
              <option value="BINANCE">Binance</option>
              <option value="KUCOIN">KuCoin</option>
              <option value="KRAKEN">Kraken</option>
              <option value="COINBASE">Coinbase</option>
            </select>
          </div>

          {/* API Key */}
          <div>
            <label className="label">API Key</label>
            <input
              type="text"
              className="input font-mono text-xs"
              placeholder="Paste your API key..."
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value.trim() })}
              required
            />
          </div>

          {/* API Secret */}
          <div>
            <label className="label">API Secret</label>
            <input
              type="password"
              className="input font-mono text-xs"
              placeholder="Paste your API secret..."
              value={form.apiSecret}
              onChange={(e) => setForm({ ...form, apiSecret: e.target.value.trim() })}
              required
            />
          </div>

          {/* Passphrase — KuCoin uniquement */}
          {needsPassphrase && (
            <div>
              <label className="label">
                Passphrase
                <span className="text-red-400 ml-1">*</span>
                <span className="text-slate-500 font-normal ml-1">(KuCoin only)</span>
              </label>
              <input
                type="password"
                className="input font-mono text-xs border-yellow-500/50
                           focus:border-yellow-500 focus:ring-yellow-500/20"
                placeholder="The passphrase you set when creating the API key"
                value={form.passphrase}
                onChange={(e) => setForm({ ...form, passphrase: e.target.value })}
                required
              />
              <p className="text-xs text-yellow-400/70 mt-1">
                This is the passphrase YOU chose when creating the API key on KuCoin,
                not your account password.
              </p>
            </div>
          )}

          {/* Guide */}
          {guide && (
            <div className="bg-[#161B27] rounded-lg p-3 space-y-1">
              <p className="text-xs font-medium text-slate-300 mb-2">
                How to get {form.exchange} API keys:
              </p>
              {guide.steps.map((step, i) => (
                <p key={i} className="text-xs text-slate-400">
                  {i + 1}. {step}
                </p>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={isLoading}>
              {isLoading ? 'Connecting & syncing...' : 'Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
