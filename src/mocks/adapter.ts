import type { AxiosAdapter, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import {
  INITIAL_ATTACHMENTS,
  INITIAL_CRANES,
  INITIAL_CUSTOMERS,
  INITIAL_LIFTING_DEVICES,
  INITIAL_PLANS,
  INITIAL_RIGGING_ITEMS,
  INITIAL_TRUCKS,
  MOCK_USERS,
  toPlanSummary,
} from "./data"
import { previewCalculation } from "@/lib/calculation"
import type {
  Attachment,
  Crane,
  Customer,
  LiftingDevice,
  RiggingItem,
  RiggingPlanDetail,
  RiggingPlanRequest,
  Truck,
} from "@/types/liftcore"

let customers = [...INITIAL_CUSTOMERS]
let cranes = [...INITIAL_CRANES]
let trucks = [...INITIAL_TRUCKS]
let riggingItems = [...INITIAL_RIGGING_ITEMS]
let liftingDevices = [...INITIAL_LIFTING_DEVICES]
let plans = [...INITIAL_PLANS]
const attachmentsMap: Record<number, Attachment[]> = { ...INITIAL_ATTACHMENTS }

function jsonResponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 200 ? "OK" : status === 201 ? "Created" : "No Content",
    headers: { "content-type": "application/json" },
    config,
  }
}

function errorResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  type: string,
  message: string,
  details: string[] = []
): Promise<never> {
  const errorPayload = {
    type,
    message,
    instance: config.headers?.["X-Correlation-ID"] || "mock-uuid",
    request: `${(config.method || "GET").toUpperCase()} ${config.url || ""}`,
    status,
    error: status === 409 ? "Conflict" : status === 404 ? "Not Found" : status === 400 ? "Bad Request" : "Error",
    timestamp: new Date().toISOString(),
    details,
  }

  const error = new Error(message) as Error & { response: AxiosResponse; isAxiosError: boolean }
  error.response = {
    data: errorPayload,
    status,
    statusText: errorPayload.error,
    headers: { "content-type": "application/json" },
    config,
  }
  error.isAxiosError = true
  return Promise.reject(error)
}

function parseJsonBody<T>(config: AxiosRequestConfig): T {
  if (typeof config.data === "string") {
    try {
      return JSON.parse(config.data) as T
    } catch {
      return {} as T
    }
  }
  return (config.data as T) || ({} as T)
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, 120))

  const url = (config.url || "").replace(/^\/?api\/v1\/?/, "").replace(/^\//, "")
  const method = (config.method || "GET").toUpperCase()

  if (url === "auth/login" && method === "POST") {
    const { email, password } = parseJsonBody<{ email?: string; password?: string }>(config)
    const found = MOCK_USERS[email || ""]
    if (!found || (password && password !== found.passwordHash)) {
      return errorResponse(config, 401, "INVALID_CREDENTIALS", "E-mail ou senha incorretos.")
    }
    return jsonResponse(config, {
      accessToken: `mock-jwt-token-for-${found.user.userId}`,
      user: found.user,
      expiresIn: 3600,
    })
  }

  if (url === "auth/refresh" && method === "POST") {
    const user = MOCK_USERS["engenheiro@weg.net"].user
    return jsonResponse(config, {
      accessToken: "mock-refreshed-jwt-token",
      user,
      expiresIn: 3600,
    })
  }

  if (url === "auth/me" && method === "GET") {
    return jsonResponse(config, MOCK_USERS["engenheiro@weg.net"].user)
  }

  if (url === "auth/logout" && method === "POST") {
    return jsonResponse(config, { success: true })
  }

  if (url === "customers" && method === "GET") {
    return jsonResponse(config, customers)
  }

  const customerIdMatch = url.match(/^customers\/(\d+)$/)
  if (customerIdMatch) {
    const id = Number(customerIdMatch[1])
    const customer = customers.find((c) => c.id === id)
    if (!customer) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Cliente ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, customer)
    if (method === "PUT") {
      const body = parseJsonBody<Partial<Customer>>(config)
      const updated: Customer = {
        ...customer,
        ...body,
        updatedAt: new Date().toISOString(),
      }
      customers = customers.map((c) => (c.id === id ? updated : c))
      return jsonResponse(config, updated)
    }
    if (method === "DELETE") {
      const hasPlans = plans.some((p) => p.customer.id === id)
      if (hasPlans) {
        return errorResponse(
          config,
          409,
          "RESOURCE_CANNOT_BE_DELETED",
          `O cliente "${customer.name}" não pode ser excluído porque possui Planos de Rigging vinculados.`,
          [`ID do cliente: ${id}`, "Violação de integridade referencial"]
        )
      }
      customers = customers.filter((c) => c.id !== id)
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "customers" && method === "POST") {
    const body = parseJsonBody<{ name: string; cnpj?: string | null }>(config)
    const newCustomer: Customer = {
      id: Math.max(0, ...customers.map((c) => c.id)) + 1,
      name: body.name,
      cnpj: body.cnpj || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    customers.push(newCustomer)
    return jsonResponse(config, newCustomer, 201)
  }

  if (url === "cranes" && method === "GET") return jsonResponse(config, cranes)

  const craneIdMatch = url.match(/^cranes\/(\d+)$/)
  if (craneIdMatch) {
    const id = Number(craneIdMatch[1])
    const crane = cranes.find((c) => c.id === id)
    if (!crane) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Guindaste ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, crane)
    if (method === "PUT") {
      const body = parseJsonBody<Partial<Crane>>(config)
      const updated: Crane = { ...crane, ...body, updatedAt: new Date().toISOString() }
      cranes = cranes.map((c) => (c.id === id ? updated : c))
      return jsonResponse(config, updated)
    }
    if (method === "DELETE") {
      const hasPlans = plans.some((p) => p.craneConfiguration.crane.id === id)
      if (hasPlans) {
        return errorResponse(
          config,
          409,
          "RESOURCE_CANNOT_BE_DELETED",
          `O guindaste "${crane.model}" não pode ser excluído porque está em uso em Planos de Rigging.`,
          [`ID do guindaste: ${id}`]
        )
      }
      cranes = cranes.filter((c) => c.id !== id)
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "cranes" && method === "POST") {
    const body = parseJsonBody<{ model: string; nominalCapacityKg: number }>(config)
    const newCrane: Crane = {
      id: Math.max(0, ...cranes.map((c) => c.id)) + 1,
      model: body.model,
      nominalCapacityKg: Number(body.nominalCapacityKg),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    cranes.push(newCrane)
    return jsonResponse(config, newCrane, 201)
  }

  if (url === "trucks" && method === "GET") return jsonResponse(config, trucks)

  const truckIdMatch = url.match(/^trucks\/(\d+)$/)
  if (truckIdMatch) {
    const id = Number(truckIdMatch[1])
    const truck = trucks.find((t) => t.id === id)
    if (!truck) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Caminhão ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, truck)
    if (method === "PUT") {
      const body = parseJsonBody<Partial<Truck>>(config)
      const updated: Truck = { ...truck, ...body, updatedAt: new Date().toISOString() }
      trucks = trucks.map((t) => (t.id === id ? updated : t))
      return jsonResponse(config, updated)
    }
    if (method === "DELETE") {
      const hasPlans = plans.some((p) => p.craneConfiguration.truck?.id === id)
      if (hasPlans) {
        return errorResponse(
          config,
          409,
          "RESOURCE_CANNOT_BE_DELETED",
          `O caminhão placa "${truck.plate}" não pode ser excluído porque está vinculado a Planos de Rigging.`,
          [`ID do caminhão: ${id}`]
        )
      }
      trucks = trucks.filter((t) => t.id !== id)
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "trucks" && method === "POST") {
    const body = parseJsonBody<{ model: string; chassis: string; plate: string; manufactureYear: number }>(config)
    const newTruck: Truck = {
      id: Math.max(0, ...trucks.map((t) => t.id)) + 1,
      model: body.model,
      chassis: body.chassis.toUpperCase(),
      plate: body.plate.toUpperCase(),
      manufactureYear: Number(body.manufactureYear),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    trucks.push(newTruck)
    return jsonResponse(config, newTruck, 201)
  }

  if (url === "rigging-items" && method === "GET") return jsonResponse(config, riggingItems)

  const riggingItemIdMatch = url.match(/^rigging-items\/(\d+)$/)
  if (riggingItemIdMatch) {
    const id = Number(riggingItemIdMatch[1])
    const item = riggingItems.find((i) => i.id === id)
    if (!item) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Item de rigging ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, item)
    if (method === "PUT") {
      const body = parseJsonBody<Partial<RiggingItem>>(config)
      const updated: RiggingItem = { ...item, ...body, updatedAt: new Date().toISOString() }
      riggingItems = riggingItems.map((i) => (i.id === id ? updated : i))
      return jsonResponse(config, updated)
    }
    if (method === "DELETE") {
      const inPlan = plans.some((p) => p.riggingItems.some((ri) => ri.riggingItem.id === id))
      if (inPlan) {
        return errorResponse(
          config,
          409,
          "RESOURCE_CANNOT_BE_DELETED",
          `O item "${item.description}" não pode ser excluído pois está utilizado em Planos de Rigging.`,
          [`ID do item: ${id}`]
        )
      }
      riggingItems = riggingItems.filter((i) => i.id !== id)
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "rigging-items" && method === "POST") {
    const body = parseJsonBody<{ description: string; unitWeightKg: number; capacityKg: number }>(config)
    const newItem: RiggingItem = {
      id: Math.max(0, ...riggingItems.map((i) => i.id)) + 1,
      description: body.description,
      unitWeightKg: Number(body.unitWeightKg),
      capacityKg: Number(body.capacityKg),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    riggingItems.push(newItem)
    return jsonResponse(config, newItem, 201)
  }

  if (url === "lifting-devices" && method === "GET") return jsonResponse(config, liftingDevices)

  const liftingDeviceIdMatch = url.match(/^lifting-devices\/(\d+)$/)
  if (liftingDeviceIdMatch) {
    const id = Number(liftingDeviceIdMatch[1])
    const dev = liftingDevices.find((d) => d.id === id)
    if (!dev) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Dispositivo ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, dev)
    if (method === "PUT") {
      const body = parseJsonBody<Partial<LiftingDevice>>(config)
      const updated: LiftingDevice = { ...dev, ...body, updatedAt: new Date().toISOString() }
      liftingDevices = liftingDevices.map((d) => (d.id === id ? updated : d))
      return jsonResponse(config, updated)
    }
    if (method === "DELETE") {
      const inPlan = plans.some((p) => p.liftingDevices.some((ld) => ld.liftingDevice.id === id))
      if (inPlan) {
        return errorResponse(
          config,
          409,
          "RESOURCE_CANNOT_BE_DELETED",
          `O dispositivo "${dev.description}" não pode ser excluído pois está utilizado em Planos de Rigging.`,
          [`ID do dispositivo: ${id}`]
        )
      }
      liftingDevices = liftingDevices.filter((d) => d.id !== id)
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "lifting-devices" && method === "POST") {
    const body = parseJsonBody<{ description: string; unitWeightKg: number; drawingReference?: string | null }>(config)
    const newDevice: LiftingDevice = {
      id: Math.max(0, ...liftingDevices.map((d) => d.id)) + 1,
      description: body.description,
      drawingReference: body.drawingReference || null,
      unitWeightKg: Number(body.unitWeightKg),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    liftingDevices.push(newDevice)
    return jsonResponse(config, newDevice, 201)
  }

  if (url === "rigging-plans" && method === "GET") {
    const summaries = plans.map(toPlanSummary)
    return jsonResponse(config, summaries)
  }

  const planCalculationsMatch = url.match(/^rigging-plans\/(\d+)\/calculations$/)
  if (planCalculationsMatch && method === "GET") {
    const id = Number(planCalculationsMatch[1])
    const plan = plans.find((p) => p.id === id)
    if (!plan) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Plano ${id} não encontrado.`)
    return jsonResponse(config, plan.calculation)
  }

  const planAttachmentsMatch = url.match(/^rigging-plans\/(\d+)\/attachments$/)
  if (planAttachmentsMatch) {
    const planId = Number(planAttachmentsMatch[1])
    if (method === "GET") {
      return jsonResponse(config, attachmentsMap[planId] || [])
    }
    if (method === "POST") {
      const newAtt: Attachment = {
        id: Math.floor(Math.random() * 9000) + 1000,
        type: "ART",
        filename: "documento_anexo_mock.pdf",
        sizeBytes: 1048576,
        contentType: "application/pdf",
        createdAt: new Date().toISOString(),
      }
      if (!attachmentsMap[planId]) attachmentsMap[planId] = []
      attachmentsMap[planId].push(newAtt)
      return jsonResponse(config, newAtt, 201)
    }
  }

  const attachmentDownloadMatch = url.match(/^rigging-plans\/(\d+)\/attachments\/(\d+)$/)
  if (attachmentDownloadMatch) {
    const planId = Number(attachmentDownloadMatch[1])
    const attId = Number(attachmentDownloadMatch[2])
    const att = (attachmentsMap[planId] || []).find((a) => a.id === attId)
    if (!att) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Anexo ${attId} não encontrado.`)

    if (method === "GET") {
      const blob = new Blob([`Conteúdo simulado do anexo ${att.filename}`], { type: att.contentType })
      return {
        data: blob,
        status: 200,
        statusText: "OK",
        headers: {
          "content-type": att.contentType,
          "content-disposition": `attachment; filename="${att.filename}"`,
        },
        config,
      } as unknown as AxiosResponse
    }
    if (method === "DELETE") {
      attachmentsMap[planId] = (attachmentsMap[planId] || []).filter((a) => a.id !== attId)
      return jsonResponse(config, null, 204)
    }
  }

  const planIdMatch = url.match(/^rigging-plans\/(\d+)$/)
  if (planIdMatch) {
    const id = Number(planIdMatch[1])
    const plan = plans.find((p) => p.id === id)
    if (!plan) return errorResponse(config, 404, "RESOURCE_NOT_FOUND", `Plano de Rigging ${id} não encontrado.`)

    if (method === "GET") return jsonResponse(config, plan)

    if (method === "PUT") {
      const body = parseJsonBody<RiggingPlanRequest>(config)
      const customer = customers.find((c) => c.id === body.customerId) || plan.customer
      const crane = cranes.find((c) => c.id === body.craneConfiguration.craneId) || plan.craneConfiguration.crane
      const truck = body.craneConfiguration.truckId
        ? trucks.find((t) => t.id === body.craneConfiguration.truckId) || null
        : null

      const mappedRiggingItems = (body.riggingItems || []).map((ri, idx) => {
        const item = riggingItems.find((r) => r.id === ri.riggingItemId) || INITIAL_RIGGING_ITEMS[0]
        return { id: idx + 1, riggingItem: item, quantity: ri.quantity }
      })

      const mappedLiftingDevices = (body.liftingDevices || []).map((ld, idx) => {
        const dev = liftingDevices.find((d) => d.id === ld.liftingDeviceId) || INITIAL_LIFTING_DEVICES[0]
        return { id: idx + 1, liftingDevice: dev, quantity: ld.quantity }
      })

      const calcResult = previewCalculation({
        loadWeightKg: body.load.weightKg,
        loadCapacityKg: body.craneConfiguration.loadCapacityKg,
        riggingItems: mappedRiggingItems.map((r) => ({
          unitWeightKg: r.riggingItem.unitWeightKg,
          quantity: r.quantity,
        })),
        liftingDevices: mappedLiftingDevices.map((d) => ({
          unitWeightKg: d.liftingDevice.unitWeightKg,
          quantity: d.quantity,
        })),
      }) || plan.calculation

      const updatedPlan: RiggingPlanDetail = {
        ...plan,
        revision: body.revision,
        status: body.status,
        planDate: body.planDate,
        address: body.address,
        customer,
        load: body.load,
        craneConfiguration: {
          crane,
          truck,
          boomLengthCm: body.craneConfiguration.boomLengthCm,
          operationRadiusCm: body.craneConfiguration.operationRadiusCm,
          loadCapacityKg: body.craneConfiguration.loadCapacityKg,
        },
        riggingItems: mappedRiggingItems,
        liftingDevices: mappedLiftingDevices,
        calculation: calcResult,
        updatedAt: new Date().toISOString(),
      }

      plans = plans.map((p) => (p.id === id ? updatedPlan : p))
      return jsonResponse(config, updatedPlan)
    }

    if (method === "DELETE") {
      plans = plans.filter((p) => p.id !== id)
      delete attachmentsMap[id]
      return jsonResponse(config, null, 204)
    }
  }

  if (url === "rigging-plans" && method === "POST") {
    const body = parseJsonBody<RiggingPlanRequest>(config)
    const customer = customers.find((c) => c.id === body.customerId) || customers[0]
    const crane = cranes.find((c) => c.id === body.craneConfiguration.craneId) || cranes[0]
    const truck = body.craneConfiguration.truckId
      ? trucks.find((t) => t.id === body.craneConfiguration.truckId) || null
      : null

    const nextId = Math.max(0, ...plans.map((p) => p.id)) + 1
    const nextNumber = body.number || Math.max(1000, ...plans.map((p) => p.number)) + 1

    const mappedRiggingItems = (body.riggingItems || []).map((ri, idx) => {
      const item = riggingItems.find((r) => r.id === ri.riggingItemId) || INITIAL_RIGGING_ITEMS[0]
      return { id: idx + 1, riggingItem: item, quantity: ri.quantity }
    })

    const mappedLiftingDevices = (body.liftingDevices || []).map((ld, idx) => {
      const dev = liftingDevices.find((d) => d.id === ld.liftingDeviceId) || INITIAL_LIFTING_DEVICES[0]
      return { id: idx + 1, liftingDevice: dev, quantity: ld.quantity }
    })

    const calcResult = previewCalculation({
      loadWeightKg: body.load.weightKg,
      loadCapacityKg: body.craneConfiguration.loadCapacityKg,
      riggingItems: mappedRiggingItems.map((r) => ({
        unitWeightKg: r.riggingItem.unitWeightKg,
        quantity: r.quantity,
      })),
      liftingDevices: mappedLiftingDevices.map((d) => ({
        unitWeightKg: d.liftingDevice.unitWeightKg,
        quantity: d.quantity,
      })),
    }) || {
      loadWeightKg: body.load.weightKg,
      riggingWeightKg: 0,
      liftingDeviceWeightKg: 0,
      grossLoadKg: body.load.weightKg,
      loadCapacityKg: body.craneConfiguration.loadCapacityKg,
      utilizationRate: 0,
      safetyStatus: "OK",
    }

    const newPlan: RiggingPlanDetail = {
      id: nextId,
      number: nextNumber,
      revision: body.revision ?? 0,
      status: body.status || "DRAFT",
      planDate: body.planDate || new Date().toISOString().slice(0, 10),
      address: body.address || "",
      customer,
      load: body.load,
      craneConfiguration: {
        crane,
        truck,
        boomLengthCm: body.craneConfiguration.boomLengthCm,
        operationRadiusCm: body.craneConfiguration.operationRadiusCm,
        loadCapacityKg: body.craneConfiguration.loadCapacityKg,
      },
      riggingItems: mappedRiggingItems,
      liftingDevices: mappedLiftingDevices,
      calculation: calcResult,
      createdBy: "engenheiro@weg.net",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    plans.unshift(newPlan)
    attachmentsMap[nextId] = []
    return jsonResponse(config, newPlan, 201)
  }

  if (url === "ai/report" && method === "POST") {
    const ctx = parseJsonBody<Record<string, any>>(config)
    const rawNum = String(ctx.planNumber || "").trim()
    const docNum = rawNum.toUpperCase().startsWith("PR-") ? rawNum : `PR-${rawNum || "NOVO"}`
    const boom = Math.max(1, Number(ctx.boomLengthM) || 15)
    const radius = Math.max(0.5, Number(ctx.operationRadiusM) || 5)
    const angleDeg = (Math.acos(Math.min(1, Math.max(0.08, radius / boom))) * 180) / Math.PI
    const gross = Number(ctx.grossWeightKg) || 0
    const momentTfM = ((gross / 1000) * radius).toFixed(2)
    const report = `PARECER TÉCNICO DE CONFORMIDADE NORMATIVA (NR-11 / NR-18 / ASME B30.5)
DOCUMENTO: ${docNum} · Rev. 0${ctx.revision ?? 0} · LIFTCORE ENGENHARIA
CLIENTE: ${ctx.customerName || "Kaefer Rip Serviços Industriais Ltda"} · LOCAL: ${ctx.address || "Curitiba/PR"}
CARGA: ${ctx.loadDesc || "Carga Industrial"} (${gross.toFixed(1)} kg brutos)

1. ANÁLISE CINEMÁTICA E CAPACIDADE DA MÁQUINA:
- ${ctx.craneModel || "Guindaste"} com lança de ${boom.toFixed(2)} m, raio ${radius.toFixed(2)} m (ângulo θ = ${angleDeg.toFixed(1)}°).
- Momento de tombamento: M = ${momentTfM} tf·m | Utilização: ${(Number(ctx.utilizationRate) || 0).toFixed(2)}% (${ctx.safetyStatus || "OK"}).

2. GEOTECNIA (CIRIA C703) E VENTO (ASME B30.5):
- Pressão atuante no solo: ${(Number(ctx.groundPressureTPerM2) || 15.2).toFixed(2)} t/m² frente a ${(Number(ctx.soilCapacityTPerM2) || 18).toFixed(2)} t/m² admissíveis.
- Vento configurado: ${(Number(ctx.windSpeedMs) || 4).toFixed(1)} m/s | Raio de isolamento NR-18: ${(radius + 2).toFixed(2)} m.`

    return jsonResponse(config, {
      report,
      provider: "Motor Especialista Local (Modo Offline)",
      model: "liftcore-deterministic-v2",
      fallbackUsed: true,
    })
  }

  if (url === "ai/chat" && method === "POST") {
    const body = parseJsonBody<{ question: string; context: Record<string, any> }>(config)
    const ctx = body.context || {}
    const boom = Math.max(1, Number(ctx.boomLengthM) || 15)
    const radius = Math.max(0.5, Number(ctx.operationRadiusM) || 5)
    const angleDeg = (Math.acos(Math.min(1, Math.max(0.08, radius / boom))) * 180) / Math.PI
    const gross = Number(ctx.grossWeightKg) || 0
    const momentTfM = ((gross / 1000) * radius).toFixed(2)

    return jsonResponse(config, {
      answer: `Análise imediata (${ctx.loadDesc || "Operação"}):\n• Utilização: ${(Number(ctx.utilizationRate) || 0).toFixed(2)}% (${ctx.safetyStatus || "OK"}) — Carga bruta ${gross.toFixed(1)} kg vs capacidade ${(Number(ctx.capacityAtRadiusKg) || 0).toFixed(1)} kg.\n• Geometria: Lança ${boom.toFixed(2)} m em ângulo θ = ${angleDeg.toFixed(1)}°, momento tombador ${momentTfM} tf·m.\n• Geotecnia: Pressão ${(Number(ctx.groundPressureTPerM2) || 15.2).toFixed(2)} t/m² / ${(Number(ctx.soilCapacityTPerM2) || 18).toFixed(2)} t/m² admissíveis e isolamento NR-18 de ${(radius + 2).toFixed(2)} m.`,
      provider: "Motor Especialista Local (Modo Offline)",
      model: "liftcore-deterministic-v2",
      fallbackUsed: true,
    })
  }

  if (url === "ai/parse-art" && method === "POST") {
    return jsonResponse(config, {
      artNumber: "1720264496217",
      customerName: "Kaefer Rip Serviços Industriais Ltda",
      address: "Av. Juscelino Kubitschek de Oliveira, 11800 - CIC, Curitiba/PR",
      loadDesc: "Chiller Carrier 30XW Condensação a Água",
      loadWeightKg: 3450,
      operationRadiusM: 5.0,
      boomLengthM: 15.0,
      confidence: 99.4,
      provider: "Extrator NLP Local",
      fallbackUsed: true,
    })
  }

  return errorResponse(config, 404, "ENDPOINT_NOT_FOUND", `Endpoint não encontrado no mock: ${method} /${url}`)
}
