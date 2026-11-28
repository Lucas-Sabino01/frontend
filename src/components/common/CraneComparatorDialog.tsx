import { Check, Construction, HelpCircle, ShieldAlert, ShieldCheck } from "lucide-react"
import { formatKg, formatPercent } from "@/lib/format"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Crane } from "@/types/liftcore"
import { cn } from "@/lib/utils"

export interface CraneComparatorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cranes: Crane[]
  selectedCraneId: number | string
  onSelectCrane: (craneId: number, estimatedCapacityKg: number) => void
  grossLoadKg: number
  operationRadiusM: number
}

export function CraneComparatorDialog({
  open,
  onOpenChange,
  cranes,
  selectedCraneId,
  onSelectCrane,
  grossLoadKg,
  operationRadiusM,
}: CraneComparatorDialogProps) {
  const validRadius = Math.max(2.5, operationRadiusM)

  const comparisons = cranes.map((crane) => {
    const nominalCap = crane.nominalCapacityKg
    const rMin = 3.0
    const radiusFactor = Math.pow(rMin / validRadius, 0.82)
    const estimatedCapacityKg = Math.round(
      Math.min(nominalCap * 0.95, Math.max(1000, nominalCap * radiusFactor))
    )

    const utilizationRate = grossLoadKg > 0 ? (grossLoadKg / estimatedCapacityKg) * 100 : 0

    let status: "RECOMMENDED" | "ATTENTION" | "OVERLOAD" | "OVERSIZED" = "RECOMMENDED"
    if (utilizationRate > 85) {
      status = "OVERLOAD"
    } else if (utilizationRate > 75) {
      status = "ATTENTION"
    } else if (utilizationRate < 40) {
      status = "OVERSIZED"
    } else {
      status = "RECOMMENDED"
    }

    return {
      crane,
      estimatedCapacityKg,
      utilizationRate,
      status,
    }
  })

  const sortedComparisons = [...comparisons].sort((a, b) => {
    const priority = { RECOMMENDED: 0, ATTENTION: 1, OVERSIZED: 2, OVERLOAD: 3 }
    return priority[a.status] - priority[b.status]
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-card border-border text-card-foreground font-mono text-xs p-6 rounded-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Construction className="size-4 text-brand" />
            <DialogTitle className="font-heading text-base font-bold text-foreground">
              Comparador Inteligente de Guindastes
            </DialogTitle>
          </div>
          <DialogDescription className="text-muted-foreground text-xs font-sans">
            Análise determinística da frota para raio de{" "}
            <strong className="text-foreground font-mono">{validRadius.toFixed(2)} m</strong> e carga bruta de{" "}
            <strong className="text-amber-700 dark:text-amber-400 font-mono">{formatKg(grossLoadKg)}</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto pr-1">
          {sortedComparisons.length === 0 ? (
            <p className="text-muted-foreground italic text-center py-6">
              Nenhum guindaste cadastrado na frota.
            </p>
          ) : (
            sortedComparisons.map(({ crane, estimatedCapacityKg, utilizationRate, status }) => {
              const isCurrent = String(crane.id) === String(selectedCraneId)
              return (
                <div
                  key={crane.id}
                  className={cn(
                    "p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                    isCurrent
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border bg-background/70 hover:bg-muted/60"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground font-heading">{crane.model}</span>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-md bg-primary text-primary-foreground font-bold text-[9px] uppercase">
                          Atual
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>Cap. Nominal: {formatKg(crane.nominalCapacityKg)}</span>
                      <span>·</span>
                      <span className="text-foreground/90">
                        Cap. no Raio: <strong className="text-foreground font-data">{formatKg(estimatedCapacityKg)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:text-right shrink-0">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 sm:justify-end">
                        {status === "RECOMMENDED" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-500/40 px-2 py-0.5 rounded-md">
                            <ShieldCheck className="size-3" />
                            RECOMENDADO
                          </span>
                        )}
                        {status === "ATTENTION" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-500/40 px-2 py-0.5 rounded-md">
                            <ShieldAlert className="size-3" />
                            ATENÇÃO (&gt;75%)
                          </span>
                        )}
                        {status === "OVERLOAD" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-800 bg-red-100 border border-red-300 dark:text-red-300 dark:bg-red-950/60 dark:border-red-500/50 px-2 py-0.5 rounded-md">
                            <ShieldAlert className="size-3" />
                            INSUFICIENTE
                          </span>
                        )}
                        {status === "OVERSIZED" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-md">
                            <HelpCircle className="size-3" />
                            SOBREDIMENSIONADO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-data font-bold text-foreground">
                        Utilização: {formatPercent(utilizationRate)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="xs"
                      onClick={() => {
                        onSelectCrane(Number(crane.id), estimatedCapacityKg)
                        onOpenChange(false)
                      }}
                      disabled={isCurrent || status === "OVERLOAD"}
                      className={cn(
                        "text-xs font-semibold h-8 rounded-lg px-3 cursor-pointer",
                        isCurrent
                          ? "bg-muted text-muted-foreground cursor-default"
                          : status === "RECOMMENDED"
                          ? "bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
                          : "border border-border bg-card text-foreground hover:bg-muted"
                      )}
                    >
                      {isCurrent ? (
                        <>
                          <Check className="size-3 mr-1" />
                          Selecionado
                        </>
                      ) : (
                        "Aplicar"
                      )}
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
