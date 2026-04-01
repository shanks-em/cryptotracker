// =============================================================================
// CryptoTracker — Client Axios
// Gestion automatique du JWT : injection, refresh, et redirection
// =============================================================================

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import Cookies from 'js-cookie'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'

// Instance principale
export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// ─── Request Interceptor ──────────────────────────────────────
// Injecte le Bearer token sur chaque requête
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = Cookies.get('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ─── Response Interceptor ─────────────────────────────────────
// Sur 401 : tente de rafraîchir le token, sinon redirige vers /login
let isRefreshing  = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject:  (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => {
    if (error) p.reject(error)
    else       p.resolve(token!)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Si un refresh est déjà en cours, met en file d'attente
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing            = true

      const refreshToken = Cookies.get('refreshToken')
      if (!refreshToken) {
        redirectToLogin()
        return Promise.reject(error)
      }

      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken })

        // Stocke les nouveaux tokens
        Cookies.set('accessToken',  data.accessToken,  { expires: 1 / 96 }) // 15 min
        Cookies.set('refreshToken', data.refreshToken, { expires: 7 })      // 7 jours

        processQueue(null, data.accessToken)
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        redirectToLogin()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

function redirectToLogin() {
  Cookies.remove('accessToken')
  Cookies.remove('refreshToken')
  if (typeof window !== 'undefined') {
    window.location.href = '/login'
  }
}

// =============================================================================
// API Methods — organisées par domaine
// =============================================================================

export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post('/auth/register', data).then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then((r) => r.data),

  me: () =>
    api.post('/auth/me').then((r) => r.data),
}

export const portfolioApi = {
  getAll: () =>
    api.get('/portfolios').then((r) => r.data),

  getById: (id: string) =>
    api.get(`/portfolios/${id}`).then((r) => r.data),

  create: (data: { name: string; type: string; description?: string; color?: string }) =>
    api.post('/portfolios', data).then((r) => r.data),

  update: (id: string, data: { name?: string; description?: string; color?: string }) =>
    api.patch(`/portfolios/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/portfolios/${id}`).then((r) => r.data),

  addExchange: (id: string, data: {
    exchange:    string
    apiKey:      string
    apiSecret:   string
    passphrase?: string
  }) => api.post(`/portfolios/${id}/exchange`, data).then((r) => r.data),

  addWallet: (id: string, data: {
    address:  string
    network:  string
    label?:   string
  }) => api.post(`/portfolios/${id}/wallet`, data).then((r) => r.data),

  sync: (id: string) =>
    api.post(`/portfolios/${id}/sync`).then((r) => r.data),
}

export const transactionApi = {
  getByPortfolio: (portfolioId: string, page = 1, limit = 50) =>
    api.get(`/transactions/portfolio/${portfolioId}`, { params: { page, limit } })
       .then((r) => r.data),

  create: (data: {
    portfolioId: string
    assetId:     string
    type:        string
    quantity:    number
    priceUsd:    number
    feeUsd?:     number
    notes?:      string
    executedAt:  string
  }) => api.post('/transactions', data).then((r) => r.data),

  delete: (id: string) =>
    api.delete(`/transactions/${id}`).then((r) => r.data),
}

export const analyticsApi = {
  getGlobal: () =>
    api.get('/analytics/global').then((r) => r.data),

  getPortfolio: (id: string) =>
    api.get(`/analytics/portfolio/${id}`).then((r) => r.data),
}

export const priceApi = {
  search: (query: string) =>
    api.get('/prices/search', { params: { q: query } }).then((r) => r.data),

  getCurrent: (coingeckoId: string) =>
    api.get(`/prices/${coingeckoId}`).then((r) => r.data),
}
