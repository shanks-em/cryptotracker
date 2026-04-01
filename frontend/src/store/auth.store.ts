// =============================================================================
// CryptoTracker — Auth Store (Zustand)
// =============================================================================

import { create } from 'zustand'
import Cookies from 'js-cookie'
import { authApi } from '@/lib/api-client'
import type { User } from '@/types'

interface AuthState {
  user:            User | null
  isAuthenticated: boolean
  isLoading:       boolean
  error:           string | null

  // Actions
  login:      (email: string, password: string) => Promise<void>
  register:   (email: string, username: string, password: string) => Promise<void>
  logout:     () => void
  hydrate:    () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user:            null,
  isAuthenticated: false,
  isLoading:       false,
  error:           null,

  // ─── Login ──────────────────────────────────────────────────
  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const data = await authApi.login({ email, password })
      // Stocke en cookie (httpOnly non disponible en JS client)
      Cookies.set('accessToken',  data.accessToken,  { expires: 1 / 96, sameSite: 'strict' })
      Cookies.set('refreshToken', data.refreshToken, { expires: 7,      sameSite: 'strict' })
      set({ user: data.user, isAuthenticated: true, isLoading: false })
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string | string[] } } })
        ?.response?.data?.message
      set({
        error:     Array.isArray(msg) ? msg[0] : (msg ?? 'Login failed'),
        isLoading: false,
      })
      throw err
    }
  },

  // ─── Register ───────────────────────────────────────────────
  register: async (email, username, password) => {
    set({ isLoading: true, error: null })
    try {
      const data = await authApi.register({ email, username, password })
      Cookies.set('accessToken',  data.accessToken,  { expires: 1 / 96, sameSite: 'strict' })
      Cookies.set('refreshToken', data.refreshToken, { expires: 7,      sameSite: 'strict' })
      set({ user: data.user, isAuthenticated: true, isLoading: false })
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string | string[] } } })
        ?.response?.data?.message
      set({
        error:     Array.isArray(msg) ? msg[0] : (msg ?? 'Registration failed'),
        isLoading: false,
      })
      throw err
    }
  },

  // ─── Logout ─────────────────────────────────────────────────
  logout: () => {
    const refreshToken = Cookies.get('refreshToken')
    if (refreshToken) authApi.logout(refreshToken).catch(() => {})
    Cookies.remove('accessToken')
    Cookies.remove('refreshToken')
    set({ user: null, isAuthenticated: false })
    if (typeof window !== 'undefined') window.location.href = '/login'
  },

  // ─── Hydrate (vérifie si un token valide existe déjà) ───────
  hydrate: async () => {
    const token = Cookies.get('accessToken')
    if (!token) return
    try {
      const user = await authApi.me()
      set({ user, isAuthenticated: true })
    } catch {
      Cookies.remove('accessToken')
      Cookies.remove('refreshToken')
    }
  },

  clearError: () => set({ error: null }),
}))
