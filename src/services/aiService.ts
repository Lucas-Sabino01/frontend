import { api } from "./api"

export const GEMINI_KEY_STORAGE = "liftcore_gemini_api_key"

export function getStoredGeminiApiKey(): string {
  if (typeof window === "undefined") return ""
  return localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() || ""
}

export function setStoredGeminiApiKey(key: string): void {
  if (typeof window === "undefined") return
  const trimmed = key.trim()
  if (trimmed) {
    localStorage.setItem(GEMINI_KEY_STORAGE, trimmed)
  } else {
    localStorage.removeItem(GEMINI_KEY_STORAGE)
  }
}

export interface AiPlanContext {
  planNumber?: string
  revision: number
  customerName: string
  address: string
  loadDesc: string
  loadWeightKg: number
  grossWeightKg: number
  craneModel: string
  boomLengthM: number
  operationRadiusM: number
  capacityAtRadiusKg: number
  utilizationRate: number
  safetyStatus: string
  windSpeedMs: number
  groundPressureTPerM2: number
  soilCapacityTPerM2: number
  apiKey?: string
}

export interface AiReportResponse {
  report: string
  provider: string
  model: string
  fallbackUsed: boolean
}

export interface AiChatMessage {
  role: "user" | "assistant"
  text: string
}

export interface AiChatResponse {
  answer: string
  provider: string
  model: string
  fallbackUsed: boolean
}

export interface AiParseArtResponse {
  artNumber: string
  customerName: string
  address: string
  loadDesc: string
  loadWeightKg: number
  operationRadiusM: number
  boomLengthM: number
  confidence: number
  provider: string
  fallbackUsed: boolean
}

function buildHeaders(): Record<string, string> {
  const key = getStoredGeminiApiKey()
  return key ? { "X-Gemini-Api-Key": key } : {}
}

export const aiService = {
  async generateReport(context: AiPlanContext): Promise<AiReportResponse> {
    const apiKey = getStoredGeminiApiKey() || undefined
    const { data } = await api.post<AiReportResponse>(
      "/ai/report",
      { ...context, apiKey },
      { headers: buildHeaders() }
    )
    return data
  },

  async chat(
    question: string,
    context: AiPlanContext,
    history: AiChatMessage[]
  ): Promise<AiChatResponse> {
    const apiKey = getStoredGeminiApiKey() || undefined
    const { data } = await api.post<AiChatResponse>(
      "/ai/chat",
      { question, context, history, apiKey },
      { headers: buildHeaders() }
    )
    return data
  },

  async parseArt(rawText: string): Promise<AiParseArtResponse> {
    const apiKey = getStoredGeminiApiKey() || undefined
    const { data } = await api.post<AiParseArtResponse>(
      "/ai/parse-art",
      { rawText, apiKey },
      { headers: buildHeaders() }
    )
    return data
  },
}
