import type {
  Attachment,
  Crane,
  Customer,
  LiftingDevice,
  RiggingItem,
  RiggingPlanDetail,
  RiggingPlanSummary,
  Truck,
  UserPrincipal,
} from "@/types/liftcore"

export const MOCK_USERS: Record<string, { user: UserPrincipal; passwordHash: string }> = {
  "engenheiro@weg.net": {
    user: {
      userId: "usr-eng-001",
      email: "engenheiro@weg.net",
      name: "Eng. Lucas Silva",
      tenantId: "weg-industrial",
      roles: ["ENGINEER", "ADMIN"],
    },
    passwordHash: "123456",
  },
  "rigger@ribas.com.br": {
    user: {
      userId: "usr-rig-002",
      email: "rigger@ribas.com.br",
      name: "Carlos Eduardo Rigger",
      tenantId: "ribas-operacoes",
      roles: ["RIGGER"],
    },
    passwordHash: "123456",
  },
  "viewer@cliente.com.br": {
    user: {
      userId: "usr-view-003",
      email: "viewer@cliente.com.br",
      name: "Mariana Fiscal Técnica",
      tenantId: "kaefer-rip",
      roles: ["VIEWER"],
    },
    passwordHash: "123456",
  },
}

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 1,
    name: "Kaefer Rip Serviços Industriais Ltda",
    cnpj: "03498765000120",
    createdAt: "2026-01-15T08:00:00Z",
    updatedAt: "2026-01-15T08:00:00Z",
  },
  {
    id: 2,
    name: "WEG Equipamentos Elétricos S.A.",
    cnpj: "84583872000136",
    createdAt: "2026-01-20T10:30:00Z",
    updatedAt: "2026-01-20T10:30:00Z",
  },
  {
    id: 3,
    name: "Petrobras — Refinaria Presidente Getúlio Vargas (REPAR)",
    cnpj: "33000167000101",
    createdAt: "2026-02-01T14:15:00Z",
    updatedAt: "2026-02-01T14:15:00Z",
  },
]

export const INITIAL_CRANES: Crane[] = [
  {
    id: 1,
    model: "Palfinger MD 45.007",
    nominalCapacityKg: 45000.0,
    createdAt: "2026-01-10T09:00:00Z",
    updatedAt: "2026-01-10T09:00:00Z",
  },
  {
    id: 2,
    model: "Madal MD300L",
    nominalCapacityKg: 30000.0,
    createdAt: "2026-01-12T11:00:00Z",
    updatedAt: "2026-01-12T11:00:00Z",
  },
  {
    id: 3,
    model: "Liebherr LTM 1100-5.2",
    nominalCapacityKg: 100000.0,
    createdAt: "2026-01-15T15:20:00Z",
    updatedAt: "2026-01-15T15:20:00Z",
  },
]

export const INITIAL_TRUCKS: Truck[] = [
  {
    id: 1,
    model: "Volvo/VM 270 6X2R",
    chassis: "93KP0R1C7DE141594",
    plate: "IUL8A16",
    manufactureYear: 2018,
    createdAt: "2026-01-10T09:00:00Z",
    updatedAt: "2026-01-10T09:00:00Z",
  },
  {
    id: 2,
    model: "Scania P 310 B8X2",
    chassis: "9BS378121DE293841",
    plate: "BRA2E19",
    manufactureYear: 2021,
    createdAt: "2026-01-14T16:00:00Z",
    updatedAt: "2026-01-14T16:00:00Z",
  },
  {
    id: 3,
    model: "Mercedes-Benz Actros 2651",
    chassis: "9BM934241LE552199",
    plate: "RBS1988",
    manufactureYear: 2023,
    createdAt: "2026-02-05T13:45:00Z",
    updatedAt: "2026-02-05T13:45:00Z",
  },
]

export const INITIAL_RIGGING_ITEMS: RiggingItem[] = [
  {
    id: 1,
    description: "Cinta plana 3m tubular dupla cap. 6t",
    unitWeightKg: 15.0,
    capacityKg: 6000.0,
    createdAt: "2026-01-08T08:00:00Z",
    updatedAt: "2026-01-08T08:00:00Z",
  },
  {
    id: 2,
    description: "Cinta plana 4m tubular dupla cap. 8t",
    unitWeightKg: 23.3,
    capacityKg: 8000.0,
    createdAt: "2026-01-08T08:30:00Z",
    updatedAt: "2026-01-08T08:30:00Z",
  },
  {
    id: 3,
    description: "Manilha Curva Alloy com pino roscado 7/8\"",
    unitWeightKg: 3.5,
    capacityKg: 6500.0,
    createdAt: "2026-01-09T10:00:00Z",
    updatedAt: "2026-01-09T10:00:00Z",
  },
  {
    id: 4,
    description: "Manilha Curva Alloy com pino roscado 1\"",
    unitWeightKg: 5.2,
    capacityKg: 8500.0,
    createdAt: "2026-01-09T10:15:00Z",
    updatedAt: "2026-01-09T10:15:00Z",
  },
  {
    id: 5,
    description: "Cabo de aço 6x25 IWRC alma de aço 3/4\" 6m",
    unitWeightKg: 18.8,
    capacityKg: 12000.0,
    createdAt: "2026-01-11T14:00:00Z",
    updatedAt: "2026-01-11T14:00:00Z",
  },
]

export const INITIAL_LIFTING_DEVICES: LiftingDevice[] = [
  {
    id: 1,
    description: "Balancim Modular Regulável 5m — Cap. 10t",
    drawingReference: "DWG-BAL-5000-REV2",
    unitWeightKg: 250.0,
    createdAt: "2026-01-05T09:00:00Z",
    updatedAt: "2026-01-05T09:00:00Z",
  },
  {
    id: 2,
    description: "Quadro Espaçador Retangular 4x2m — Cap. 25t",
    drawingReference: "DWG-QUAD-4020-REV1",
    unitWeightKg: 520.0,
    createdAt: "2026-01-18T16:30:00Z",
    updatedAt: "2026-01-18T16:30:00Z",
  },
]

export const INITIAL_PLANS: RiggingPlanDetail[] = [
  {
    id: 1,
    number: 1001,
    revision: 0,
    status: "ACTIVE",
    planDate: "2026-10-20",
    address: "WEG II — Parque Fabril Jaraguá do Sul / SC — Galpão 04",
    customer: INITIAL_CUSTOMERS[0],
    load: {
      description: "Chiller Carrier 30XW Condensação a Água",
      lengthCm: 470,
      widthCm: 195,
      heightCm: 230,
      weightKg: 3450.0,
    },
    craneConfiguration: {
      crane: INITIAL_CRANES[0],
      truck: INITIAL_TRUCKS[0],
      boomLengthCm: 510,
      operationRadiusCm: 500,
      loadCapacityKg: 5000.0,
    },
    riggingItems: [
      {
        id: 1,
        riggingItem: INITIAL_RIGGING_ITEMS[1],
        quantity: 2,
      },
    ],
    liftingDevices: [
      {
        id: 1,
        liftingDevice: INITIAL_LIFTING_DEVICES[0],
        quantity: 1,
      },
    ],
    calculation: {
      loadWeightKg: 3450.0,
      riggingWeightKg: 46.6,
      liftingDeviceWeightKg: 250.0,
      grossLoadKg: 3746.6,
      loadCapacityKg: 5000.0,
      utilizationRate: 74.93,
      safetyStatus: "OK",
      message: "Operação segura dentro dos limites normais",
    },
    createdBy: "engenheiro@weg.net",
    createdAt: "2026-10-20T10:00:00Z",
    updatedAt: "2026-10-20T10:00:00Z",
  },
  {
    id: 2,
    number: 1002,
    revision: 1,
    status: "ACTIVE",
    planDate: "2026-10-21",
    address: "REPAR — Unidade de Coqueamento U-2100 / Araucária PR",
    customer: INITIAL_CUSTOMERS[2],
    load: {
      description: "Motor Elétrico WEG W22 Magnet 315M/L",
      lengthCm: 180,
      widthCm: 110,
      heightCm: 125,
      weightKg: 4200.0,
    },
    craneConfiguration: {
      crane: INITIAL_CRANES[1],
      truck: INITIAL_TRUCKS[1],
      boomLengthCm: 1250,
      operationRadiusCm: 900,
      loadCapacityKg: 4900.0,
    },
    riggingItems: [
      {
        id: 2,
        riggingItem: INITIAL_RIGGING_ITEMS[0],
        quantity: 4,
      },
      {
        id: 3,
        riggingItem: INITIAL_RIGGING_ITEMS[2],
        quantity: 4,
      },
    ],
    liftingDevices: [
      {
        id: 2,
        liftingDevice: INITIAL_LIFTING_DEVICES[0],
        quantity: 1,
      },
    ],
    calculation: {
      loadWeightKg: 4200.0,
      riggingWeightKg: 74.0,
      liftingDeviceWeightKg: 250.0,
      grossLoadKg: 4524.0,
      loadCapacityKg: 4900.0,
      utilizationRate: 92.33,
      safetyStatus: "ATTENTION",
      message: "Operação em atenção próxima do limite (92,33%)",
    },
    createdBy: "engenheiro@weg.net",
    createdAt: "2026-10-18T14:20:00Z",
    updatedAt: "2026-10-19T09:10:00Z",
  },
  {
    id: 3,
    number: 1003,
    revision: 0,
    status: "DRAFT",
    planDate: "2026-10-25",
    address: "Subestação Guaramirim 138kV — Bay 02",
    customer: INITIAL_CUSTOMERS[1],
    load: {
      description: "Transformador Trifásico de Força 15MVA",
      lengthCm: 560,
      widthCm: 280,
      heightCm: 390,
      weightKg: 18500.0,
    },
    craneConfiguration: {
      crane: INITIAL_CRANES[2],
      truck: INITIAL_TRUCKS[2],
      boomLengthCm: 2400,
      operationRadiusCm: 1400,
      loadCapacityKg: 25000.0,
    },
    riggingItems: [
      {
        id: 4,
        riggingItem: INITIAL_RIGGING_ITEMS[4],
        quantity: 4,
      },
      {
        id: 5,
        riggingItem: INITIAL_RIGGING_ITEMS[3],
        quantity: 4,
      },
    ],
    liftingDevices: [
      {
        id: 3,
        liftingDevice: INITIAL_LIFTING_DEVICES[1],
        quantity: 1,
      },
    ],
    calculation: {
      loadWeightKg: 18500.0,
      riggingWeightKg: 96.0,
      liftingDeviceWeightKg: 520.0,
      grossLoadKg: 19116.0,
      loadCapacityKg: 25000.0,
      utilizationRate: 76.46,
      safetyStatus: "OK",
      message: "Operação segura dentro dos limites normais",
    },
    createdBy: "rigger@ribas.com.br",
    createdAt: "2026-10-20T16:40:00Z",
    updatedAt: "2026-10-20T16:40:00Z",
  },
]

export const INITIAL_ATTACHMENTS: Record<number, Attachment[]> = {
  1: [
    {
      id: 101,
      type: "ART",
      filename: "ART_Eng_Lucas_Plano_1001_CREA_SC.pdf",
      sizeBytes: 1258291,
      contentType: "application/pdf",
      createdAt: "2026-10-20T10:05:00Z",
    },
    {
      id: 102,
      type: "TECHNICAL_REPORT",
      filename: "Memorial_Descritivo_Icamento_Chiller.pdf",
      sizeBytes: 3565158,
      contentType: "application/pdf",
      createdAt: "2026-10-20T10:08:00Z",
    },
    {
      id: 103,
      type: "DRAWING",
      filename: "Prancha_01_SolidWorks_Amarracao_Chiller.dwg",
      sizeBytes: 8912896,
      contentType: "application/acad",
      createdAt: "2026-10-20T10:12:00Z",
    },
  ],
  2: [
    {
      id: 201,
      type: "ART",
      filename: "ART_REPAR_Motor_W22.pdf",
      sizeBytes: 980120,
      contentType: "application/pdf",
      createdAt: "2026-10-18T14:30:00Z",
    },
    {
      id: 202,
      type: "PHOTO",
      filename: "Foto_Patolamento_Guindaste_MD300L.jpg",
      sizeBytes: 2450190,
      contentType: "image/jpeg",
      createdAt: "2026-10-18T15:00:00Z",
    },
  ],
  3: [],
}

export function toPlanSummary(plan: RiggingPlanDetail): RiggingPlanSummary {
  return {
    id: plan.id,
    number: plan.number,
    revision: plan.revision,
    status: plan.status,
    planDate: plan.planDate,
    customerId: plan.customer.id,
    customerName: plan.customer.name,
    loadDescription: plan.load.description,
    grossLoadKg: plan.calculation.grossLoadKg,
    utilizationRate: plan.calculation.utilizationRate,
    safetyStatus: plan.calculation.safetyStatus,
    createdBy: plan.createdBy,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  }
}
