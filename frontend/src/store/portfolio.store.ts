// =============================================================================
// CryptoTracker — Portfolio Store (Zustand)
// =============================================================================

import { create } from 'zustand'
import { portfolioApi, analyticsApi } from '@/lib/api-client'
import type { Portfolio, GlobalAnalytics, PortfolioAnalytics } from '@/types'

interface PortfolioState {
  portfolios:         Portfolio[]
  globalAnalytics:    GlobalAnalytics | null
  portfolioAnalytics: Record<string, PortfolioAnalytics>
  isLoading:          boolean
  isSyncing:          boolean
  error:              string | null

  // Actions
  fetchPortfolios:         () => Promise<void>
  fetchGlobalAnalytics:    () => Promise<void>
  fetchPortfolioAnalytics: (id: string) => Promise<void>
  createPortfolio:         (data: { name: string; type: string; description?: string; color?: string }) => Promise<Portfolio>
  updatePortfolio:         (id: string, data: { name?: string; description?: string; color?: string }) => Promise<void>
  deletePortfolio:         (id: string) => Promise<void>
  syncPortfolio:           (id: string) => Promise<void>
  reset:                   () => void
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  portfolios:         [],
  globalAnalytics:    null,
  portfolioAnalytics: {},
  isLoading:          false,
  isSyncing:          false,
  error:              null,

  // ─── Fetch all portfolios ──────────────────────────────────
  fetchPortfolios: async () => {
    set({ isLoading: true, error: null })
    try {
      const data = await portfolioApi.getAll()
      set({ portfolios: data, isLoading: false })
    } catch {
      set({ error: 'Failed to load portfolios', isLoading: false })
    }
  },

  // ─── Fetch global analytics (tous portfolios agrégés) ─────
  fetchGlobalAnalytics: async () => {
    try {
      const data = await analyticsApi.getGlobal()
      set({ globalAnalytics: data })
    } catch (err) {
      console.error('Failed to fetch global analytics', err)
    }
  },

  // ─── Fetch analytics d'un portfolio spécifique ────────────
  fetchPortfolioAnalytics: async (id: string) => {
    try {
      const data = await analyticsApi.getPortfolio(id)
      set((state) => ({
        portfolioAnalytics: { ...state.portfolioAnalytics, [id]: data },
      }))
    } catch (err) {
      console.error(`Failed to fetch analytics for portfolio ${id}`, err)
    }
  },

  // ─── Créer un portfolio ────────────────────────────────────
  createPortfolio: async (data) => {
    const portfolio = await portfolioApi.create(data)
    set((state) => ({ portfolios: [...state.portfolios, portfolio] }))
    return portfolio
  },

  // ─── Modifier un portfolio ─────────────────────────────────
  updatePortfolio: async (id, data) => {
    const updated = await portfolioApi.update(id, data)
    set((state) => ({
      portfolios: state.portfolios.map((p) => (p.id === id ? { ...p, ...updated } : p)),
    }))
  },

  // ─── Supprimer un portfolio ────────────────────────────────
  deletePortfolio: async (id) => {
    await portfolioApi.delete(id)
    set((state) => ({
      portfolios: state.portfolios.filter((p) => p.id !== id),
      // Nettoie le cache analytics du portfolio supprimé
      portfolioAnalytics: Object.fromEntries(
        Object.entries(state.portfolioAnalytics).filter(([k]) => k !== id),
      ),
    }))
  },

  // ─── Sync exchange ─────────────────────────────────────────
  syncPortfolio: async (id) => {
    set({ isSyncing: true })
    try {
      await portfolioApi.sync(id)
      // Refresh les analytics après sync
      await get().fetchPortfolioAnalytics(id)
      await get().fetchGlobalAnalytics()
    } finally {
      set({ isSyncing: false })
    }
  },

  reset: () => set({
    portfolios: [], globalAnalytics: null, portfolioAnalytics: {},
  }),
}))
