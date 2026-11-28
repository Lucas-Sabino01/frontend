import type { AttachmentType, PlanStatus, Role, SafetyStatus } from "@/types/liftcore"

export const SAFETY_META: Record<
  SafetyStatus,
  { label: string; description: string; className: string; barClassName: string }
> = {
  OK: {
    label: "OK",
    description: "Operação segura dentro dos limites normais",
    className: "border-safety-ok/40 bg-safety-ok/10 text-safety-ok",
    barClassName: "bg-safety-ok",
  },
  ATTENTION: {
    label: "Atenção",
    description: "Operação em atenção próxima do limite",
    className: "border-safety-attention/40 bg-safety-attention/10 text-safety-attention",
    barClassName: "bg-safety-attention",
  },
  CRITICAL: {
    label: "Crítico",
    description: "Sobrecarga crítica do guindaste!",
    className:
      "border-safety-critical/60 bg-safety-critical/15 text-safety-critical animate-critical-pulse",
    barClassName: "bg-safety-critical",
  },
}

export const PLAN_STATUS_META: Record<PlanStatus, { label: string; className: string }> = {
  DRAFT: { label: "Rascunho", className: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold" },
  ACTIVE: { label: "Ativo", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold" },
  ARCHIVED: { label: "Arquivado", className: "border-border bg-muted text-muted-foreground font-medium" },
}

export const ATTACHMENT_TYPE_META: Record<AttachmentType, { label: string; short: string }> = {
  ART: { label: "ART — Anotação de Responsabilidade Técnica", short: "ART" },
  TECHNICAL_REPORT: { label: "Laudo Técnico", short: "Laudo" },
  CREA: { label: "Registro CREA", short: "CREA" },
  DRAWING: { label: "Prancha / Desenho CAD (SolidWorks)", short: "Desenho" },
  PHOTO: { label: "Foto", short: "Foto" },
  OTHER: { label: "Outro", short: "Outro" },
}

export const ROLE_META: Record<Role, { label: string; className: string }> = {
  VIEWER: { label: "Visualizador", className: "border-border text-muted-foreground" },
  RIGGER: { label: "Rigger", className: "border-ribas/40 text-ribas" },
  ENGINEER: { label: "Engenheiro", className: "border-brand/40 text-brand" },
  ADMIN: { label: "Administrador", className: "border-brand bg-brand/10 text-brand" },
}

export const ATTACHMENT_RULES = {
  maxFileSizeBytes: 30 * 1024 * 1024,
  allowedExtensions: ["pdf", "png", "jpg", "jpeg", "webp", "dwg", "dxf"] as const,
} as const

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".")
  return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : ""
}

export function validateAttachmentFile(file: File): string | null {
  const ext = getFileExtension(file.name)
  if (!(ATTACHMENT_RULES.allowedExtensions as readonly string[]).includes(ext)) {
    return `Extensão ".${ext || "?"}" não permitida. Use: ${ATTACHMENT_RULES.allowedExtensions.join(", ")}.`
  }
  if (file.size > ATTACHMENT_RULES.maxFileSizeBytes) {
    return "Arquivo excede o limite de 30 MB."
  }
  return null
}
