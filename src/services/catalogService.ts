import { api } from "./api"
import type {
  Crane,
  CraneRequest,
  Customer,
  CustomerRequest,
  ID,
  LiftingDevice,
  LiftingDeviceRequest,
  RiggingItem,
  RiggingItemRequest,
  Truck,
  TruckRequest,
} from "@/types/liftcore"

export const customerService = {
  async list(): Promise<Customer[]> {
    const { data } = await api.get<Customer[]>("/customers")
    return data
  },
  async getById(id: ID): Promise<Customer> {
    const { data } = await api.get<Customer>(`/customers/${id}`)
    return data
  },
  async create(payload: CustomerRequest): Promise<Customer> {
    const { data } = await api.post<Customer>("/customers", payload)
    return data
  },
  async update(id: ID, payload: CustomerRequest): Promise<Customer> {
    const { data } = await api.put<Customer>(`/customers/${id}`, payload)
    return data
  },
  async delete(id: ID): Promise<void> {
    await api.delete(`/customers/${id}`)
  },
}

export const craneService = {
  async list(): Promise<Crane[]> {
    const { data } = await api.get<Crane[]>("/cranes")
    return data
  },
  async getById(id: ID): Promise<Crane> {
    const { data } = await api.get<Crane>(`/cranes/${id}`)
    return data
  },
  async create(payload: CraneRequest): Promise<Crane> {
    const { data } = await api.post<Crane>("/cranes", payload)
    return data
  },
  async update(id: ID, payload: CraneRequest): Promise<Crane> {
    const { data } = await api.put<Crane>(`/cranes/${id}`, payload)
    return data
  },
  async delete(id: ID): Promise<void> {
    await api.delete(`/cranes/${id}`)
  },
}

export const truckService = {
  async list(): Promise<Truck[]> {
    const { data } = await api.get<Truck[]>("/trucks")
    return data
  },
  async getById(id: ID): Promise<Truck> {
    const { data } = await api.get<Truck>(`/trucks/${id}`)
    return data
  },
  async create(payload: TruckRequest): Promise<Truck> {
    const { data } = await api.post<Truck>("/trucks", payload)
    return data
  },
  async update(id: ID, payload: TruckRequest): Promise<Truck> {
    const { data } = await api.put<Truck>(`/trucks/${id}`, payload)
    return data
  },
  async delete(id: ID): Promise<void> {
    await api.delete(`/trucks/${id}`)
  },
}

export const riggingItemService = {
  async list(): Promise<RiggingItem[]> {
    const { data } = await api.get<RiggingItem[]>("/rigging-items")
    return data
  },
  async getById(id: ID): Promise<RiggingItem> {
    const { data } = await api.get<RiggingItem>(`/rigging-items/${id}`)
    return data
  },
  async create(payload: RiggingItemRequest): Promise<RiggingItem> {
    const { data } = await api.post<RiggingItem>("/rigging-items", payload)
    return data
  },
  async update(id: ID, payload: RiggingItemRequest): Promise<RiggingItem> {
    const { data } = await api.put<RiggingItem>(`/rigging-items/${id}`, payload)
    return data
  },
  async delete(id: ID): Promise<void> {
    await api.delete(`/rigging-items/${id}`)
  },
}

export const liftingDeviceService = {
  async list(): Promise<LiftingDevice[]> {
    const { data } = await api.get<LiftingDevice[]>("/lifting-devices")
    return data
  },
  async getById(id: ID): Promise<LiftingDevice> {
    const { data } = await api.get<LiftingDevice>(`/lifting-devices/${id}`)
    return data
  },
  async create(payload: LiftingDeviceRequest): Promise<LiftingDevice> {
    const { data } = await api.post<LiftingDevice>("/lifting-devices", payload)
    return data
  },
  async update(id: ID, payload: LiftingDeviceRequest): Promise<LiftingDevice> {
    const { data } = await api.put<LiftingDevice>(`/lifting-devices/${id}`, payload)
    return data
  },
  async delete(id: ID): Promise<void> {
    await api.delete(`/lifting-devices/${id}`)
  },
}
