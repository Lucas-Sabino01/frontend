import type { CalculationSummary, SafetyStatus } from "@/types/liftcore"

export const SAFETY_THRESHOLDS = {
  attention: 85,
  critical: 100,
} as const

export function roundHalfUp(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.sign(value) * (Math.round(Math.abs(value) * factor + Number.EPSILON) / factor)
}

export function classifySafety(utilizationRate: number): SafetyStatus {
  if (utilizationRate > SAFETY_THRESHOLDS.critical) return "CRITICAL"
  if (utilizationRate > SAFETY_THRESHOLDS.attention) return "ATTENTION"
  return "OK"
}

export interface CalculationInput {
  loadWeightKg: number
  loadCapacityKg: number
  riggingItems: Array<{ unitWeightKg: number; quantity: number }>
  liftingDevices: Array<{ unitWeightKg: number; quantity: number }>
}

const sumWeights = (items: Array<{ unitWeightKg: number; quantity: number }>) =>
  items.reduce((acc, i) => acc + (i.unitWeightKg || 0) * (i.quantity || 0), 0)

export function previewCalculation(input: CalculationInput): CalculationSummary | null {
  const { loadWeightKg, loadCapacityKg } = input
  if (!(loadWeightKg > 0) || !(loadCapacityKg > 0)) return null

  const riggingWeightKg = roundHalfUp(sumWeights(input.riggingItems), 1)
  const liftingDeviceWeightKg = roundHalfUp(sumWeights(input.liftingDevices), 1)
  const grossLoadKg = roundHalfUp(loadWeightKg + riggingWeightKg + liftingDeviceWeightKg, 1)
  const utilizationRate = roundHalfUp((grossLoadKg / loadCapacityKg) * 100, 2)

  return {
    loadWeightKg: roundHalfUp(loadWeightKg, 1),
    riggingWeightKg,
    liftingDeviceWeightKg,
    grossLoadKg,
    loadCapacityKg: roundHalfUp(loadCapacityKg, 1),
    utilizationRate,
    safetyStatus: classifySafety(utilizationRate),
  }
}

export function calculateSlingTension(
  loadWeightKg: number,
  angleDeg: number = 0,
  legsCount: number = 2,
  capacityKg: number = 1000
) {
  const safeLegs = Math.max(1, legsCount)
  const clampedAngle = Math.min(65, Math.max(0, angleDeg))
  const alphaRad = (clampedAngle * Math.PI) / 180
  const cosAlpha = Math.cos(alphaRad)
  const angleFactor = cosAlpha > 0.05 ? 1 / cosAlpha : 1.0

  const nominalLoadPerLegKg = loadWeightKg / safeLegs
  const effectiveTensionKg = nominalLoadPerLegKg * angleFactor
  const utilizationRate = capacityKg > 0 ? (effectiveTensionKg / capacityKg) * 100 : 0

  let status: SafetyStatus = "OK"
  if (utilizationRate > 85) {
    status = "CRITICAL"
  } else if (utilizationRate > 70) {
    status = "ATTENTION"
  }

  return {
    angleDeg: clampedAngle,
    legsCount: safeLegs,
    cosAlpha: roundHalfUp(cosAlpha, 4),
    angleFactor: roundHalfUp(angleFactor, 3),
    nominalLoadPerLegKg: roundHalfUp(nominalLoadPerLegKg, 1),
    effectiveTensionKg: roundHalfUp(effectiveTensionKg, 1),
    utilizationRate: roundHalfUp(utilizationRate, 1),
    safetyStatus: status,
  }
}

