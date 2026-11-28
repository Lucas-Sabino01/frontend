import { api } from "./api"
import type {
  CalculationSummary,
  ID,
  RiggingPlanDetail,
  RiggingPlanRequest,
  RiggingPlanSummary,
} from "@/types/liftcore"

export const planService = {
  async list(): Promise<RiggingPlanSummary[]> {
    const { data } = await api.get<RiggingPlanSummary[]>("/rigging-plans")
    return data
  },

  async getById(id: ID): Promise<RiggingPlanDetail> {
    const { data } = await api.get<RiggingPlanDetail>(`/rigging-plans/${id}`)
    return data
  },

  async create(payload: RiggingPlanRequest): Promise<RiggingPlanDetail> {
    const { data } = await api.post<RiggingPlanDetail>("/rigging-plans", payload)
    return data
  },

  async update(id: ID, payload: RiggingPlanRequest): Promise<RiggingPlanDetail> {
    const { data } = await api.put<RiggingPlanDetail>(`/rigging-plans/${id}`, payload)
    return data
  },

  async delete(id: ID): Promise<void> {
    await api.delete(`/rigging-plans/${id}`)
  },

  async getCalculations(id: ID): Promise<CalculationSummary> {
    const { data } = await api.get<CalculationSummary>(`/rigging-plans/${id}/calculations`)
    return data
  },
}
