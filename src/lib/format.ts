
const LOCALE = "pt-BR"

const kgFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const tonFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const meterFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const intFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })
const percentFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatKg(value: number | null | undefined, withUnit = true): string {
  if (value == null || Number.isNaN(value)) return "—"
  return withUnit ? `${kgFormatter.format(value)} kg` : kgFormatter.format(value)
}

export const kgToTonnes = (kg: number) => kg / 1000

export function formatTonnes(kg: number | null | undefined, withUnit = true): string {
  if (kg == null || Number.isNaN(kg)) return "—"
  const t = tonFormatter.format(kgToTonnes(kg))
  return withUnit ? `${t} t` : t
}

export const cmToMeters = (cm: number) => cm / 100

export const metersToCm = (m: number) => Math.round(m * 100)

export function formatMeters(cm: number | null | undefined, withUnit = true): string {
  if (cm == null || Number.isNaN(cm)) return "—"
  const m = meterFormatter.format(cmToMeters(cm))
  return withUnit ? `${m} m` : m
}

export function formatCm(cm: number | null | undefined, withUnit = true): string {
  if (cm == null || Number.isNaN(cm)) return "—"
  const v = intFormatter.format(cm)
  return withUnit ? `${v} cm` : v
}

export function formatDimensionsCm(l: number, w: number, h: number): string {
  return `${intFormatter.format(l)} × ${intFormatter.format(w)} × ${intFormatter.format(h)} cm`
}

export type LengthUnit = "m" | "cm"

export function parseLocaleNumber(input: string): number | null {
  const raw = input.trim().replace(/\s/g, "")
  if (!raw) return null
  let normalized = raw
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".")
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

export function parseLengthToCm(input: string, defaultUnit: LengthUnit = "cm"): number | null {
  const match = input.trim().toLowerCase().match(/^([\d.,\s]+)\s*(cm|m)?$/)
  if (!match) return null
  const value = parseLocaleNumber(match[1])
  if (value == null) return null
  const unit = (match[2] as LengthUnit | undefined) ?? defaultUnit
  return unit === "m" ? metersToCm(value) : Math.round(value)
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—"
  return `${percentFormatter.format(value)}%`
}

export const onlyDigits = (v: string) => v.replace(/\D/g, "")

export function maskCnpj(value: string): string {
  const d = onlyDigits(value).slice(0, 14)
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2")
}

export function formatCnpj(value: string | null | undefined): string {
  if (!value) return "—"
  return onlyDigits(value).length === 14 ? maskCnpj(value) : value
}

export function isValidCnpj(value: string): boolean {
  const cnpj = onlyDigits(value)
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false
  const calc = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, w, i) => acc + Number(cnpj[i]) * w, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return calc(12) === Number(cnpj[12]) && calc(13) === Number(cnpj[13])
}

export const normalizePlate = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7)

export const PLATE_REGEX = /^[A-Z]{3}\d[A-Z0-9]\d{2}$/

export function formatPlate(v: string | null | undefined): string {
  if (!v) return "—"
  const p = normalizePlate(v)
  return p.length === 7 ? `${p.slice(0, 3)}-${p.slice(3)}` : p
}

export const normalizeChassis = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17)
export const CHASSIS_REGEX = /^[A-HJ-NPR-Z0-9]{17}$/

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const [y, m, d] = iso.slice(0, 10).split("-")
  return y && m && d ? `${d}/${m}/${y}` : iso
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(LOCALE, { dateStyle: "short", timeStyle: "short" })
}

export function todayISO(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || Number.isNaN(bytes)) return "—"
  if (bytes < 1024) return `${bytes} B`
  const units = ["KB", "MB", "GB"]
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} ${units[i]}`
}

export function formatPlanNumber(number: number, revision?: number): string {
  const n = String(number).padStart(4, "0")
  return revision != null ? `PR-${n} · Rev. ${revision}` : `PR-${n}`
}
