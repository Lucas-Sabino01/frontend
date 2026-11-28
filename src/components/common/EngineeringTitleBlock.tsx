import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DatePicker } from "@/components/common/DatePicker"
import { QrCode } from "lucide-react"
import type { PlanStatus } from "@/types/liftcore"

interface EngineeringTitleBlockProps {
  planNumber: string
  revision: number
  status: PlanStatus
  onStatusChange: (status: PlanStatus) => void
  customerName: string
  address: string
  planDate: string
  onPlanDateChange?: (date: string) => void
  isCritical: boolean
  readOnly?: boolean
  artNumber?: string
  onOpenAudit?: () => void
}

export function EngineeringTitleBlock({
  planNumber,
  revision,
  status,
  onStatusChange,
  customerName,
  address,
  planDate,
  onPlanDateChange,
  isCritical,
  readOnly = false,
  artNumber = "1720264496217",
  onOpenAudit,
}: EngineeringTitleBlockProps) {
  return (
    <div className="w-full border border-border bg-card text-card-foreground font-mono text-xs select-none shadow-xs rounded-xl overflow-hidden">
      <div className="grid grid-cols-12 border-b border-border bg-muted/40 divide-x divide-border">
        <div className="col-span-12 md:col-span-7 p-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-heading font-black text-sm tracking-wider text-foreground">
              LIFTCORE
            </span>
            <span className="text-[10px] text-muted-foreground">|</span>
            <span className="text-[11px] font-semibold text-foreground/80 uppercase tracking-tight">
              Memorial de Cálculo e Estudo de Rigging
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground hidden sm:inline">
            NBR 15637 · ASME B30.5
          </span>
        </div>

        <div className="col-span-6 md:col-span-3 p-2.5 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Doc. Nº:</span>
          <span className="font-bold text-primary tracking-wider">{planNumber}</span>
        </div>

        <div className="col-span-6 md:col-span-2 p-2.5 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Revisão:</span>
          <span className="font-bold text-foreground">R{revision}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 border-b border-border divide-x divide-border">
        <div className="col-span-12 sm:col-span-6 md:col-span-5 p-2 flex flex-col justify-center">
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Contratante / Cliente</span>
          <span className="font-semibold text-foreground truncate">
            {customerName || "Nenhum cliente selecionado"}
          </span>
        </div>

        <div className="col-span-12 sm:col-span-6 md:col-span-4 p-2 flex flex-col justify-center">
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Local da Obra / Setor</span>
          <span className="text-foreground/80 truncate" title={address}>
            {address || "Local não informado"}
          </span>
        </div>

        <div className="col-span-6 md:col-span-3 p-1.5 flex items-center justify-between gap-2">
          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Data do Plano</span>
            {readOnly || !onPlanDateChange ? (
              <span className="text-foreground font-data">
                {planDate ? new Date(planDate).toLocaleDateString("pt-BR") : "--/--/----"}
              </span>
            ) : (
              <DatePicker
                value={planDate}
                onChange={onPlanDateChange}
                className="h-7 text-xs bg-background border-border text-foreground"
              />
            )}
          </div>
          <div className="flex flex-col text-right shrink-0">
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Classificação</span>
            <span
              className={
                isCritical
                  ? "text-red-600 dark:text-red-400 font-bold tracking-tight text-[11px]"
                  : "text-emerald-600 dark:text-emerald-400 font-semibold tracking-tight text-[11px]"
              }
            >
              {isCritical ? "IÇAMENTO CRÍTICO (>75%)" : "IÇAMENTO PADRÃO"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 divide-x divide-border bg-muted/20">
        <div className="col-span-12 sm:col-span-8 p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 text-[11px]">
            <div>
              <span className="text-[9px] uppercase text-muted-foreground block">Resp. Técnico / R.T.</span>
              <span className="text-foreground">Eng. Lucas Silva</span>
            </div>
            <div className="border-l border-border pl-3">
              <span className="text-[9px] uppercase text-muted-foreground block">Registro / CREA</span>
              <span className="text-foreground">142.890-D / SC</span>
            </div>
            <div className="border-l border-border pl-3 hidden md:block">
              <span className="text-[9px] uppercase text-muted-foreground block">ART CREA-PR</span>
              {onOpenAudit ? (
                <button
                  type="button"
                  onClick={onOpenAudit}
                  className="text-primary font-semibold hover:underline flex items-center gap-1 group text-[11px]"
                  title="Clique para inspecionar auditoria e QR Code"
                >
                  <span>{artNumber}</span>
                  <QrCode className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                </button>
              ) : (
                <span className="text-primary font-semibold">{artNumber}</span>
              )}
            </div>
          </div>
        </div>

        <div className="col-span-12 sm:col-span-4 p-2 flex items-center justify-between gap-2">
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Status do Plano:</span>
          {readOnly ? (
            <span className="font-bold text-foreground">{status}</span>
          ) : (
            <div className="w-40">
              <Select
                value={status}
                onValueChange={(val) => onStatusChange(val as PlanStatus)}
                items={[
                  { value: "DRAFT", label: "Rascunho (DRAFT)" },
                  { value: "ACTIVE", label: "Ativo / Aprovado (ACTIVE)" },
                  { value: "ARCHIVED", label: "Arquivado (ARCHIVED)" },
                ]}
              >
                <SelectTrigger className="h-7 text-xs bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="DRAFT">Rascunho (DRAFT)</SelectItem>
                    <SelectItem value="ACTIVE">Ativo / Aprovado (ACTIVE)</SelectItem>
                    <SelectItem value="ARCHIVED">Arquivado (ARCHIVED)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
