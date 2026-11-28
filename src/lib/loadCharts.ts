
export interface LoadChartInput {
  nominalCapacityKg: number
  boomLengthM: number
  operationRadiusM: number
  craneModel?: string
}

export interface LoadChartResult {
  capacityKg: number
  maxSafeRadiusM: number
  governingLimit: "STRUCTURAL" | "TIPPING"
  chartNote: string
}

const BOOM_AXIS = [10, 15, 22, 30, 40, 50]
const RADIUS_AXIS = [3, 4, 6, 8, 10, 12, 16, 20, 26, 32, 40]

const NORMALIZED_CHART: number[][] = [
  [0.96, 0.88, 0.72, 0.54, 0.36, 0.24],
  [0.82, 0.78, 0.66, 0.51, 0.35, 0.23],
  [0.58, 0.56, 0.51, 0.43, 0.31, 0.21],
  [0.42, 0.41, 0.39, 0.35, 0.27, 0.19],
  [0.00, 0.31, 0.30, 0.28, 0.23, 0.17],
  [0.00, 0.24, 0.24, 0.23, 0.19, 0.15],
  [0.00, 0.00, 0.16, 0.16, 0.14, 0.115],
  [0.00, 0.00, 0.11, 0.115, 0.105, 0.09],
  [0.00, 0.00, 0.00, 0.075, 0.072, 0.064],
  [0.00, 0.00, 0.00, 0.00, 0.050, 0.046],
  [0.00, 0.00, 0.00, 0.00, 0.00, 0.031],
]

function clampIndex(axis: number[], val: number): [number, number, number] {
  if (val <= axis[0]) return [0, 0, 0]
  const last = axis.length - 1
  if (val >= axis[last]) return [last, last, 0]
  for (let i = 0; i < last; i++) {
    if (val >= axis[i] && val <= axis[i + 1]) {
      const t = (val - axis[i]) / (axis[i + 1] - axis[i])
      return [i, i + 1, t]
    }
  }
  return [last, last, 0]
}

export function interpolateCraneCapacity({
  nominalCapacityKg,
  boomLengthM,
  operationRadiusM,
  craneModel,
}: LoadChartInput): LoadChartResult {
  const safeNom = Math.max(5000, nominalCapacityKg || 45000)
  const safeBoom = Math.max(8, boomLengthM || 15)
  const maxSafeRadiusM = Number((safeBoom * 0.92).toFixed(1))
  const safeRadius = Math.max(2.5, Math.min(operationRadiusM || 5, maxSafeRadiusM))

  const [b0, b1, tb] = clampIndex(BOOM_AXIS, safeBoom)
  const [r0, r1, tr] = clampIndex(RADIUS_AXIS, safeRadius)

  const getCell = (ri: number, bi: number) => {
    const raw = NORMALIZED_CHART[ri][bi]
    if (raw > 0) return raw
    const rRef = RADIUS_AXIS[ri]
    const bRef = BOOM_AXIS[bi]
    const boomPenalty = Math.max(0.45, 1 - (bRef - 10) * 0.011)
    return Math.max(0.02, Math.min(0.95, (2.85 / Math.pow(rRef, 1.05)) * boomPenalty))
  }

  const c00 = getCell(r0, b0)
  const c01 = getCell(r0, b1)
  const c10 = getCell(r1, b0)
  const c11 = getCell(r1, b1)

  const top = c00 + (c01 - c00) * tb
  const bottom = c10 + (c11 - c10) * tb
  const factor = top + (bottom - top) * tr

  const rawKg = safeNom * factor
  const capacityKg = Math.max(500, Math.round(rawKg / 50) * 50)

  const governingLimit: "STRUCTURAL" | "TIPPING" = safeRadius <= 7 ? "STRUCTURAL" : "TIPPING"
  const modelTag = craneModel ? `${craneModel}` : "Tabela ISO 4305"

  return {
    capacityKg,
    maxSafeRadiusM,
    governingLimit,
    chartNote: `${modelTag} · L=${safeBoom.toFixed(1)}m × R=${safeRadius.toFixed(1)}m (${
      governingLimit === "STRUCTURAL" ? "Limite Estrutural" : "Momento de Tombamento 75%"
    })`,
  }
}

