
export interface SoilCapacity {
  id: string
  label: string
  capacityTonsPerM2: number
  description: string
}

export const SOIL_CAPACITIES: SoilCapacity[] = [
  {
    id: "concrete",
    label: "Concreto Armado Industrial (40,0 t/m²)",
    capacityTonsPerM2: 40.0,
    description: "Piso industrial de concreto usinado com armadura dupla",
  },
  {
    id: "asphalt_heavy",
    label: "Pavimento Asfáltico Pesado (25,0 t/m²)",
    capacityTonsPerM2: 25.0,
    description: "Asfalto de pista pesada sobre subleito compactado",
  },
  {
    id: "compacted_gravel",
    label: "Base de Brita Compactada - BGS (18,0 t/m²)",
    capacityTonsPerM2: 18.0,
    description: "Brita graduada compactada (canteiros industriais)",
  },
  {
    id: "stiff_clay",
    label: "Solo Argiloso Rijo / Firme (12,0 t/m²)",
    capacityTonsPerM2: 12.0,
    description: "Terreno natural argiloso seco com boa consistência",
  },
  {
    id: "medium_sand",
    label: "Solo Arenoso Médio / Terraplenagem (8,0 t/m²)",
    capacityTonsPerM2: 8.0,
    description: "Aterro compactado padrão ou areia medianamente densa",
  },
  {
    id: "loose_ground",
    label: "Solo Fraco / Aterro Recente (5,0 t/m²)",
    capacityTonsPerM2: 5.0,
    description: "Aterro frouxo ou solo úmido — requer dormentes estendidos",
  },
]

export interface MatOption {
  id: string
  label: string
  shortLabel: string
  sideM: number
  areaM2: number
  type: string
}

export const MAT_OPTIONS: MatOption[] = [
  {
    id: "steel_08",
    label: "0,80 x 0,80 m (0,64 m²) · Prato de Aço",
    shortLabel: "Prato Aço 0,80x0,80m (0,64 m²)",
    sideM: 0.8,
    areaM2: 0.64,
    type: "Prato de Aço Original",
  },
  {
    id: "timber_10",
    label: "1,00 x 1,00 m (1,00 m²) · Prancha Standard",
    shortLabel: "Prancha 1,00x1,00m (1,00 m²)",
    sideM: 1.0,
    areaM2: 1.0,
    type: "Placa Metálica / Madeira",
  },
  {
    id: "timber_12",
    label: "1,20 x 1,20 m (1,44 m²) · Dormentes Padrão Ribas",
    shortLabel: "Dormentes Madeira 1,20x1,20m (1,44 m²)",
    sideM: 1.2,
    areaM2: 1.44,
    type: "Dormentes de Madeira de Lei",
  },
  {
    id: "timber_15",
    label: "1,50 x 1,50 m (2,25 m²) · Pranchão Expandido",
    shortLabel: "Pranchão 1,50x1,50m (2,25 m²)",
    sideM: 1.5,
    areaM2: 2.25,
    type: "Estrutura de Dormentes Cruzados",
  },
  {
    id: "mat_20",
    label: "2,00 x 2,00 m (4,00 m²) · Esteira Pesada",
    shortLabel: "Esteira Heavy Duty 2,00x2,00m (4,00 m²)",
    sideM: 2.0,
    areaM2: 4.0,
    type: "Esteira de Rigging Heavy Duty",
  },
]

export type SlewingQuadrant = "rear" | "right" | "left" | "front"

export const QUADRANT_OPTIONS: Array<{ value: SlewingQuadrant; label: string }> = [
  { value: "rear", label: "Sobre a Traseira (0° / Popa)" },
  { value: "right", label: "Lateral Direita (90° / Boreste)" },
  { value: "left", label: "Lateral Esquerda (270° / Bombordo)" },
  { value: "front", label: "Sobre a Cabine (180° / Proa)" },
]

export type PadCode = "P1" | "P2" | "P3" | "P4"

export interface OutriggerPhysicsInput {
  grossLoadKg: number
  operationRadiusM: number
  craneCapacityKg?: number
  soilId?: string
  matId?: string
  quadrant?: SlewingQuadrant
}

export interface OutriggerPhysicsResult {
  rDE: number
  rDD: number
  rTE: number
  rTD: number
  maxReactionT: number
  criticalPadCode: PadCode
  criticalPadLabel: string
  groundPressureTPerM2: number
  soilCapacityTPerM2: number
  matAreaM2: number
  matSideM: number
  matLabel: string
  matShortLabel: string
  matType: string
  soilLabel: string
  soilDescription: string
  utilizationRate: number
  status: "OK" | "ATTENTION" | "CRITICAL"
  craneWeightKg: number
  craneWeightT: number
  grossLoadT: number
  totalMassT: number
}

export function calculateOutriggerPhysics({
  grossLoadKg,
  operationRadiusM,
  craneCapacityKg = 45000,
  soilId = "compacted_gravel",
  matId = "timber_12",
  quadrant = "right",
}: OutriggerPhysicsInput): OutriggerPhysicsResult {
  const soil = SOIL_CAPACITIES.find((s) => s.id === soilId) || SOIL_CAPACITIES[2]
  const mat = MAT_OPTIONS.find((m) => m.id === matId) || MAT_OPTIONS[2]

  const safeCapKg = craneCapacityKg > 0 ? craneCapacityKg : 45000
  const craneWeightKg = Math.max(32000, Math.round(safeCapKg * 0.85))
  const safeGrossKg = Math.max(0, grossLoadKg)
  const safeRadiusM = Math.max(1, operationRadiusM)

  const craneWeightT = craneWeightKg / 1000
  const grossLoadT = safeGrossKg / 1000
  const totalMassT = (craneWeightKg + safeGrossKg) / 1000

  let fDE = 0.25
  let fDD = 0.25
  let fTE = 0.25
  let fTD = 0.25

  const momentFactor = Math.min(0.2, (safeRadiusM * grossLoadT) / (craneWeightT * 3))

  switch (quadrant) {
    case "right":
      fDD = 0.25 + 0.15 + momentFactor
      fTD = 0.25 + 0.25 + momentFactor * 1.2
      fDE = Math.max(0.04, 0.25 - 0.15 - momentFactor * 0.5)
      fTE = Math.max(0.04, 0.25 - 0.25 - momentFactor * 0.7)
      break
    case "left":
      fDE = 0.25 + 0.15 + momentFactor
      fTE = 0.25 + 0.25 + momentFactor * 1.2
      fDD = Math.max(0.04, 0.25 - 0.15 - momentFactor * 0.5)
      fTD = Math.max(0.04, 0.25 - 0.25 - momentFactor * 0.7)
      break
    case "rear":
      fTE = 0.25 + 0.22 + momentFactor
      fTD = 0.25 + 0.22 + momentFactor
      fDE = Math.max(0.03, 0.25 - 0.22 - momentFactor)
      fDD = Math.max(0.03, 0.25 - 0.22 - momentFactor)
      break
    case "front":
      fDE = 0.25 + 0.2 + momentFactor
      fDD = 0.25 + 0.2 + momentFactor
      fTE = Math.max(0.05, 0.25 - 0.2 - momentFactor)
      fTD = Math.max(0.05, 0.25 - 0.2 - momentFactor)
      break
  }

  const sumF = fDE + fDD + fTE + fTD
  const rDE = (fDE / sumF) * totalMassT
  const rDD = (fDD / sumF) * totalMassT
  const rTE = (fTE / sumF) * totalMassT
  const rTD = (fTD / sumF) * totalMassT

  const maxReactionT = Math.max(rDE, rDD, rTE, rTD)

  let criticalPadCode: PadCode = "P4"
  let criticalPadLabel = "TD (P4 - Traseira Direita)"
  if (rTD === maxReactionT) {
    criticalPadCode = "P4"
    criticalPadLabel = "TD (P4 - Traseira Direita)"
  } else if (rTE === maxReactionT) {
    criticalPadCode = "P3"
    criticalPadLabel = "TE (P3 - Traseira Esquerda)"
  } else if (rDD === maxReactionT) {
    criticalPadCode = "P2"
    criticalPadLabel = "DD (P2 - Dianteira Direita)"
  } else {
    criticalPadCode = "P1"
    criticalPadLabel = "DE (P1 - Dianteira Esquerda)"
  }

  const groundPressureTPerM2 = maxReactionT / mat.areaM2
  const utilizationRate = (groundPressureTPerM2 / soil.capacityTonsPerM2) * 100

  let status: "OK" | "ATTENTION" | "CRITICAL" = "OK"
  if (utilizationRate > 100) {
    status = "CRITICAL"
  } else if (utilizationRate > 80) {
    status = "ATTENTION"
  }

  return {
    rDE,
    rDD,
    rTE,
    rTD,
    maxReactionT,
    criticalPadCode,
    criticalPadLabel,
    groundPressureTPerM2,
    soilCapacityTPerM2: soil.capacityTonsPerM2,
    matAreaM2: mat.areaM2,
    matSideM: mat.sideM,
    matLabel: mat.label,
    matShortLabel: mat.shortLabel,
    matType: mat.type,
    soilLabel: soil.label,
    soilDescription: soil.description,
    utilizationRate,
    status,
    craneWeightKg,
    craneWeightT,
    grossLoadT,
    totalMassT,
  }
}

