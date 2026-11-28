
export type ID = number
export type ISODate = string
export type ISODateTime = string

export const ROLES = ["VIEWER", "RIGGER", "ENGINEER", "ADMIN"] as const
export type Role = (typeof ROLES)[number]

export interface UserPrincipal {
  userId: string
  email: string
  name: string
  tenantId: string
  roles: Role[]
}

export interface LoginRequest {
  email: string
  password: string
}

export interface MfaVerifyRequest {
  mfaToken: string
  code: string
}

export interface AuthResponse {
  accessToken: string
  user: UserPrincipal
  expiresIn?: number
}

export interface MfaChallenge {
  type: "MFA_REQUIRED"
  mfaToken: string
  expiresIn: number
  message?: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface ApiError {
  type: string
  message: string
  instance: string
  request: string
  status: number
  error: string
  timestamp: ISODateTime
  details: string[]
}

interface Timestamps {
  createdAt?: ISODateTime
  updatedAt?: ISODateTime
}

export interface Customer extends Timestamps {
  id: ID
  name: string
  cnpj: string | null
}
export interface CustomerRequest {
  name: string
  cnpj?: string | null
}

export interface Crane extends Timestamps {
  id: ID
  model: string
  nominalCapacityKg: number
}
export interface CraneRequest {
  model: string
  nominalCapacityKg: number
}

export interface Truck extends Timestamps {
  id: ID
  model: string
  chassis: string
  plate: string
  manufactureYear: number
}
export interface TruckRequest {
  model: string
  chassis: string
  plate: string
  manufactureYear: number
}

export interface RiggingItem extends Timestamps {
  id: ID
  description: string
  unitWeightKg: number
  capacityKg: number
  weightKg?: number
  type?: string
}
export interface RiggingItemRequest {
  description: string
  unitWeightKg: number
  capacityKg: number
}

export interface LiftingDevice extends Timestamps {
  id: ID
  description: string
  drawingReference: string | null
  unitWeightKg: number
  weightKg?: number
  capacityKg?: number
}
export interface LiftingDeviceRequest {
  description: string
  drawingReference?: string | null
  unitWeightKg: number
}

export const SAFETY_STATUSES = ["OK", "ATTENTION", "CRITICAL"] as const
export type SafetyStatus = (typeof SAFETY_STATUSES)[number]

export interface CalculationSummary {
  loadWeightKg: number
  riggingWeightKg: number
  liftingDeviceWeightKg: number
  grossLoadKg: number
  loadCapacityKg: number
  utilizationRate: number
  safetyStatus: SafetyStatus
  message?: string
}

export const PLAN_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const
export type PlanStatus = (typeof PLAN_STATUSES)[number]

export interface PlanLoad {
  description: string
  lengthCm: number
  widthCm: number
  heightCm: number
  weightKg: number
}

export interface PlanCraneConfigurationRequest {
  craneId: ID
  truckId: ID | null
  boomLengthCm: number
  operationRadiusCm: number
  loadCapacityKg: number
}

export interface PlanRiggingItemRequest {
  riggingItemId: ID
  quantity: number
}

export interface PlanLiftingDeviceRequest {
  liftingDeviceId: ID
  quantity: number
}

export interface RiggingPlanRequest {
  number?: number | null
  revision: number
  status: PlanStatus
  planDate: ISODate
  address: string
  customerId: ID
  load: PlanLoad
  craneConfiguration: PlanCraneConfigurationRequest
  riggingItems: PlanRiggingItemRequest[]
  liftingDevices: PlanLiftingDeviceRequest[]
}

export interface RiggingPlanSummary {
  id: ID
  number: number
  revision: number
  status: PlanStatus
  planDate: ISODate
  customerId: ID
  customerName: string
  loadDescription: string
  grossLoadKg: number
  utilizationRate: number
  safetyStatus: SafetyStatus
  createdBy: string | null
  createdAt?: ISODateTime
  updatedAt?: ISODateTime
}

export interface PlanCraneConfiguration {
  crane: Crane
  truck: Truck | null
  boomLengthCm: number
  operationRadiusCm: number
  loadCapacityKg: number
}

export interface PlanRiggingItem {
  id?: ID
  riggingItem: RiggingItem
  quantity: number
}

export interface PlanLiftingDevice {
  id?: ID
  liftingDevice: LiftingDevice
  quantity: number
}

export interface RiggingPlanDetail {
  id: ID
  number: number
  revision: number
  status: PlanStatus
  planDate: ISODate
  address: string
  customer: Customer
  load: PlanLoad
  craneConfiguration: PlanCraneConfiguration
  riggingItems: PlanRiggingItem[]
  liftingDevices: PlanLiftingDevice[]
  calculation: CalculationSummary
  createdBy: string | null
  createdAt?: ISODateTime
  updatedAt?: ISODateTime
}

export const ATTACHMENT_TYPES = [
  "ART",
  "TECHNICAL_REPORT",
  "CREA",
  "DRAWING",
  "PHOTO",
  "OTHER",
] as const
export type AttachmentType = (typeof ATTACHMENT_TYPES)[number]

export interface Attachment {
  id: ID
  type: AttachmentType
  filename: string
  sizeBytes: number
  contentType: string
  createdAt: ISODateTime
  previewUrl?: string
}
