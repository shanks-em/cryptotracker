'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth.store'

export default function RegisterPage() {
  const router = useRouter()
  const { register, isLoading, error, clearError } = useAuthStore()

  const [form, setForm] = useState({
    email:    '',
    username: '',
    password: '',
    confirm:  '',
  })
  const [localError, setLocalError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    setLocalError('')

    if (form.password !== form.confirm) {
      setLocalError('Passwords do not match')
      return
    }
    if (form.password.length < 8) {
      setLocalError('Password must be at least 8 characters')
      return
    }

    try {
      await register(form.email, form.username, form.password)
      router.push('/dashboard')
    } catch {
      // Erreur déjà dans le store
    }
  }

  const displayError = localError || error

  return (
    <div className="card">
      <h2 className="text-xl font-semibold text-white mb-6">Create account</h2>

      {displayError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400
                        rounded-lg px-4 py-3 text-sm mb-5">
          {displayError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="label">Username</label>
          <input
            type="text"
            className="input"
            placeholder="satoshi"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
            minLength={3}
            maxLength={30}
          />
          <p className="text-xs text-slate-500 mt-1">
            Letters, numbers, _ and - only
          </p>
        </div>

        <div>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="label">Confirm password</label>
          <input
            type="password"
            className="input"
            placeholder="Repeat your password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full mt-2"
          disabled={isLoading}
        >
          {isLoading ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500 mt-6">
        Already have an account?{' '}
        <Link href="/login" className="text-blue-400 hover:text-blue-300 transition-colors">
          Sign in
        </Link>
      </p>
    </div>
  )
}
