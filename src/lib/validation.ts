import { z } from "zod"

const currentMaxYear = new Date().getFullYear() + 1

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Informe a razão social ou nome (mín. 3 caracteres).")
    .max(120, "Nome muito extenso (máx. 120 caracteres)."),
  cnpj: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => {
        if (!val) return true
        const digits = val.replace(/\D/g, "")
        return digits.length === 14 && !/^(\d)\1{13}$/.test(digits)
      },
      { message: "CNPJ inválido — informe os 14 dígitos numéricos." }
    ),
})

export const craneSchema = z.object({
  model: z
    .string()
    .trim()
    .min(3, "Informe o fabricante e modelo do guindaste (mín. 3 caracteres).")
    .max(100, "Modelo muito extenso (máx. 100 caracteres)."),
  nominalCapacityKg: z
    .number({ error: "Informe a capacidade nominal em kg." })
    .min(500, "A capacidade nominal deve ser de pelo menos 500 kg.")
    .max(2_000_000, "Capacidade nominal acima do limite (máx. 2.000.000 kg)."),
})

export const truckSchema = z.object({
  model: z
    .string()
    .trim()
    .min(3, "Informe a marca e modelo do veículo (mín. 3 caracteres)."),
  plate: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
    .refine((v) => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(v), {
      message: "Placa inválida — use o padrão Mercosul (ABC1D23) ou antigo (ABC1234).",
    }),
  chassis: z
    .string()
    .trim()
    .min(6, "Informe o código de chassi / VIN (mín. 6 caracteres).")
    .max(30, "Chassi muito extenso (máx. 30 caracteres)."),
  manufactureYear: z
    .number({ error: "Informe o ano de fabricação." })
    .int("O ano deve ser um número inteiro.")
    .min(1980, "Ano de fabricação deve ser igual ou superior a 1980.")
    .max(currentMaxYear, `Ano não pode ultrapassar ${currentMaxYear}.`),
})

export const quickTruckSchema = z.object({
  model: z
    .string()
    .trim()
    .min(3, "Informe a marca e modelo do caminhão (mín. 3 caracteres)."),
  plate: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
    .refine((v) => /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(v), {
      message: "Placa inválida (ex: ABC1D23 ou ABC1234).",
    }),
  chassis: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.length >= 6, {
      message: "Se informado, o chassi deve ter ao menos 6 caracteres.",
    }),
  manufactureYear: z
    .number({ error: "Informe um ano válido." })
    .int("Ano inválido.")
    .min(1980, "Ano mín. 1980.")
    .max(currentMaxYear, `Ano máx. ${currentMaxYear}.`),
})

export const riggingItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, "Informe a especificação técnica do acessório (mín. 3 caracteres)."),
  unitWeightKg: z
    .number({ error: "Informe o peso unitário." })
    .gt(0, "O peso unitário deve ser maior que 0 kg.")
    .max(50_000, "Peso unitário acima do limite (50.000 kg)."),
  capacityKg: z
    .number({ error: "Informe a capacidade de carga (WLL/CMT)." })
    .gt(0, "A capacidade (WLL) deve ser maior que 0 kg.")
    .max(1_000_000, "Capacidade acima do limite (1.000.000 kg)."),
})

export const liftingDeviceSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, "Informe a descrição do balancim ou dispositivo (mín. 3 caracteres)."),
  drawingReference: z
    .string()
    .trim()
    .max(60, "Referência CAD muito longa (máx. 60 caracteres).")
    .optional(),
  unitWeightKg: z
    .number({ error: "Informe o peso próprio em kg." })
    .gt(0, "O peso unitário deve ser maior que 0 kg.")
    .max(100_000, "Peso unitário acima do limite (100.000 kg)."),
})

export const planStep1Schema = z.object({
  planNumber: z
    .number({ error: "Número inválido." })
    .int("Use um número inteiro.")
    .positive("O número do plano deve ser positivo.")
    .optional(),
  customerId: z
    .union([z.number(), z.literal("")])
    .refine((v) => typeof v === "number" && v > 0, {
      message: "Selecione o cliente contratante da operação.",
    }),
  loadDesc: z
    .string()
    .trim()
    .min(3, "Informe a identificação da peça ou estudo (mín. 3 caracteres)."),
  loadWeightKg: z
    .number({ error: "Informe o peso líquido da peça." })
    .gt(0, "Informe o peso líquido da peça (> 0 kg).")
    .max(1_500_000, "Peso líquido excede o limite operacional."),
  lengthM: z
    .string()
    .trim()
    .refine((v) => Number(v) > 0 && Number(v) <= 120, {
      message: "Informe compr. > 0 m.",
    }),
  widthM: z
    .string()
    .trim()
    .refine((v) => Number(v) > 0 && Number(v) <= 120, {
      message: "Informe larg. > 0 m.",
    }),
  heightM: z
    .string()
    .trim()
    .refine((v) => Number(v) > 0 && Number(v) <= 120, {
      message: "Informe altura > 0 m.",
    }),
  planDate: z.string().min(8, "Informe a data prevista da operação."),
})

export const planStep2Schema = z
  .object({
    craneId: z
      .union([z.number(), z.literal("")])
      .refine((v) => typeof v === "number" && v > 0, {
        message: "Selecione o guindaste principal da operação.",
      }),
    boomLengthM: z
      .string()
      .trim()
      .refine((v) => Number(v) >= 3 && Number(v) <= 130, {
        message: "Informe lança entre 3 m e 130 m.",
      }),
    operationRadiusM: z
      .string()
      .trim()
      .refine((v) => Number(v) >= 1 && Number(v) <= 120, {
        message: "Informe raio ≥ 1,0 m.",
      }),
    loadCapacityKg: z
      .number({ error: "Informe a capacidade da tabela." })
      .gt(0, "Informe ou clique em 'Auto-Estimar p/ Raio' (> 0 kg)."),
  })
  .superRefine((data, ctx) => {
    const boom = Number(data.boomLengthM)
    const radius = Number(data.operationRadiusM)
    if (boom > 0 && radius > 0 && radius >= boom * 0.98) {
      ctx.addIssue({
        code: "custom",
        path: ["operationRadiusM"],
        message: "O raio deve ser menor que o comprimento da lança (limite físico).",
      })
    }
  })

export function formatZodIssues(issues: z.core.$ZodIssue[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "_form"
    if (!map[key]) {
      map[key] = issue.message
    }
  }
  return map
}

