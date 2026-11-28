import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios"

import { useApiStatus } from "@/store/apiStatusStore"
import { useAuthStore } from "@/store/authStore"
import type { AuthResponse } from "@/types/liftcore"

declare module "axios" {
  interface AxiosRequestConfig {
    _retry?: boolean
    skipAuthRefresh?: boolean
  }
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1"

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30_000,
  headers: { Accept: "application/json" },
})

export function newCorrelationId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16)
      })
}

api.interceptors.request.use(async (config) => {
  if (useApiStatus.getState().source === "mock") {
    config.adapter = await loadMockAdapter()
  }

  const headers = AxiosHeaders.from(config.headers)

  if (!headers.has("X-Correlation-ID")) headers.set("X-Correlation-ID", newCorrelationId())

  const token = useAuthStore.getState().accessToken
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`)

  config.headers = headers
  return config
})

const AUTH_PATH = /\/auth\/(login|mfa\/verify|refresh|logout|forgot-password|reset-password)/

let refreshPromise: Promise<string | null> | null = null

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<AuthResponse>("/auth/refresh", {}, { skipAuthRefresh: true })
      .then(({ data }) => {
        useAuthStore.getState().setSession(data)
        return data.accessToken
      })
      .catch(() => {
        useAuthStore.getState().clearSession()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

let mockAdapterPromise: Promise<AxiosAdapter> | null = null

function loadMockAdapter(): Promise<AxiosAdapter> {
  mockAdapterPromise ??= import("@/mocks/adapter").then((m) => m.mockAdapter)
  return mockAdapterPromise
}

function isApiErrorBody(data: unknown): boolean {
  return typeof data === "object" && data !== null && "type" in data && "status" in data
}

function isBackendUnavailable(error: AxiosError): boolean {
  if (axios.isCancel(error)) return false
  if (!error.response) return true
  const { status, data } = error.response
  return [500, 502, 503, 504].includes(status) && !isApiErrorBody(data)
}

async function switchToMocks(): Promise<AxiosAdapter> {
  const adapter = await loadMockAdapter()
  if (useApiStatus.getState().source !== "mock") {
    useApiStatus.getState().setSource("mock")
    console.warn("[LiftCore] Backend indisponível — usando dados mock (VITE_API_MOCK=auto).")
  }
  return adapter
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as InternalAxiosRequestConfig | undefined
    if (!config) return Promise.reject(error)

    if (useApiStatus.getState().mode === "auto" && isBackendUnavailable(error)) {
      const adapter = await switchToMocks()
      return adapter(config)
    }

    const isAuthCall = AUTH_PATH.test(config.url ?? "")
    if (error.response?.status === 401 && !config._retry && !config.skipAuthRefresh && !isAuthCall) {
      config._retry = true
      const token = await refreshAccessToken()
      if (token) {
        const headers = AxiosHeaders.from(config.headers)
        headers.set("Authorization", `Bearer ${token}`)
        config.headers = headers
        return api(config)
      }
    }

    return Promise.reject(error)
  },
)

export async function testAndReconnectBackend(): Promise<boolean> {
  try {
    const { data } = await axios.post<AuthResponse>(
      `${API_BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true, timeout: 4_000 },
    )
    if (data?.accessToken) {
      useAuthStore.getState().setSession(data)
    }
    useApiStatus.getState().setSource("backend")
    return true
  } catch {
    useApiStatus.getState().setSource("mock")
    return false
  }
}
