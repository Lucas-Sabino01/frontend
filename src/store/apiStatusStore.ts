import { create } from "zustand"

export type ApiMode = "auto" | "always" | "off"
export type ApiSource = "backend" | "mock"

const configuredMode = (import.meta.env.VITE_API_MOCK ?? (import.meta.env.DEV ? "auto" : "off")) as ApiMode

interface ApiStatusState {
  mode: ApiMode
  source: ApiSource
  setSource: (source: ApiSource) => void
}

export const useApiStatus = create<ApiStatusState>()((set) => ({
  mode: configuredMode,
  source: configuredMode === "always" ? "mock" : "backend",
  setSource: (source) => set({ source }),
}))
