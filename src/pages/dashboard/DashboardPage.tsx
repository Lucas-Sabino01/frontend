import * as React from "react"
import { Link, useNavigate } from "react-router"
import {
  ArrowRight,
  Construction,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  TrendingUp,
  FolderOpen,
} from "lucide-react"
import { planService } from "@/services/planService"
import { craneService, truckService } from "@/services/catalogService"
import { formatKg, formatPercent, formatPlanNumber } from "@/lib/format"
import { SafetyBadge } from "@/components/common/SafetyBadge"
import { Button } from "@/components/ui/button"
import { usePermission } from "@/store/authStore"
import type { RiggingPlanSummary } from "@/types/liftcore"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function DashboardPage() {
  const navigate = useNavigate()
  const [plans, setPlans] = React.useState<RiggingPlanSummary[]>([])
  const [craneCount, setCraneCount] = React.useState(0)
  const [truckCount, setTruckCount] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "DRAFT">("ALL")
  const canCreate = usePermission("plan:create")

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true)
      const [plansData, cranesData, trucksData] = await Promise.all([
        planService.list(),
        craneService.list().catch(() => []),
        truckService.list().catch(() => []),
      ])
      setPlans(plansData)
      setCraneCount(cranesData.length)
      setTruckCount(trucksData.length)
    } catch {
      toast.error("Erro ao carregar métricas do dashboard.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const activePlans = plans.filter((p) => p.status === "ACTIVE")
  const draftPlans = plans.filter((p) => p.status === "DRAFT")
  const criticalPlans = plans.filter(
    (p) => (p.utilizationRate || 0) > 75 || p.safetyStatus === "CRITICAL" || p.safetyStatus === "ATTENTION"
  )

  const totalGrossLoadKg = plans.reduce((acc, p) => acc + (p.grossLoadKg || 0), 0)
  const totalGrossLoadTonnes = totalGrossLoadKg / 1000

  const avgUtilizationRate =
    plans.length > 0
      ? plans.reduce((acc, p) => acc + (p.utilizationRate || 0), 0) / plans.length
      : 0

  const filteredPlans = React.useMemo(() => {
    if (statusFilter === "ACTIVE") return activePlans
    if (statusFilter === "DRAFT") return draftPlans
    return plans
  }, [plans, activePlans, draftPlans, statusFilter])

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-xl md:text-2xl font-bold text-foreground tracking-tight">
              Centro Operacional
            </h1>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-muted text-muted-foreground border border-border">
              WEG Rigging
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-sans">
            Visão consolidada de engenharia e içamentos cadastrados.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="border-border bg-card hover:bg-muted text-foreground text-xs h-9 px-3 rounded-xl transition-all shadow-xs"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5", loading && "animate-spin")} />
            <span>Atualizar</span>
          </Button>

          {canCreate && (
            <Link to="/planos/novo">
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-9 px-4 rounded-xl shadow-xs transition-all flex items-center gap-1.5"
              >
                <Plus className="size-4" />
                <span>Novo Estudo</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {criticalPlans.length > 0 && (
        <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="size-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span className="text-foreground">
              Existe(m) <strong className="text-amber-700 dark:text-amber-400 font-bold">{criticalPlans.length} plano(s)</strong> operando acima de 75% da capacidade (regime de atenção/crítico).
            </span>
          </div>
          <Link
            to="/planos"
            className="text-amber-700 dark:text-amber-400 hover:underline font-semibold text-xs inline-flex items-center gap-1 shrink-0"
          >
            <span>Ver planos em atenção</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2 hover:border-primary/40 transition-all shadow-xs">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span className="font-medium">Carga Total Içada</span>
            <Scale className="size-4 text-muted-foreground" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-data text-foreground">
                {totalGrossLoadTonnes.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-muted-foreground">toneladas</span>
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              {formatKg(totalGrossLoadKg)} bruto total
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2 hover:border-primary/40 transition-all shadow-xs">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span className="font-medium">Utilização Média</span>
            <TrendingUp className="size-4 text-muted-foreground" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  "text-2xl font-bold font-data",
                  avgUtilizationRate > 75 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {formatPercent(avgUtilizationRate)}
              </span>
              <span className="text-xs text-muted-foreground">capacidade média</span>
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              {plans.length} planos calculados
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2 hover:border-primary/40 transition-all shadow-xs">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span className="font-medium">Planos de Rigging</span>
            <Layers className="size-4 text-muted-foreground" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-data text-foreground">
                {plans.length}
              </span>
              <span className="text-xs text-muted-foreground">total</span>
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">{activePlans.length} ativos</span> ·{" "}
              <span className="text-muted-foreground">{draftPlans.length} rascunhos</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2 hover:border-primary/40 transition-all shadow-xs">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span className="font-medium">Equipamentos</span>
            <Construction className="size-4 text-muted-foreground" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-data text-foreground">
                {craneCount + truckCount}
              </span>
              <span className="text-xs text-muted-foreground">máquinas</span>
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              {craneCount} guindastes · {truckCount} caminhões
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <FolderOpen className="size-4 text-primary" />
            <h2 className="font-heading font-semibold text-foreground text-sm">
              Estudos de Rigging Recentes
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 bg-muted/60 border border-border rounded-xl text-xs font-mono">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-all",
                  statusFilter === "ALL"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Todos ({plans.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("ACTIVE")}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-all",
                  statusFilter === "ACTIVE"
                    ? "bg-card text-emerald-600 dark:text-emerald-400 font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Ativos ({activePlans.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("DRAFT")}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-all",
                  statusFilter === "DRAFT"
                    ? "bg-card text-amber-600 dark:text-amber-400 font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Rascunhos ({draftPlans.length})
              </button>
            </div>

            <Link
              to="/planos"
              className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-1 ml-2 transition-colors"
            >
              <span>Ver todos</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[11px] uppercase font-mono font-medium text-muted-foreground border-b border-border">
              <tr>
                <th className="px-5 py-3">Documento</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Carga / Descrição</th>
                <th className="px-4 py-3 text-right">Carga Bruta</th>
                <th className="px-4 py-3 text-right">Utilização</th>
                <th className="px-4 py-3 text-center">Diagnóstico</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans">
              {filteredPlans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground italic">
                    Nenhum plano de rigging encontrado com o filtro atual.
                  </td>
                </tr>
              ) : (
                filteredPlans.slice(0, 8).map((plan) => {
                  return (
                    <tr
                      key={plan.id}
                      onClick={() => navigate(`/planos/${plan.id}`)}
                      className="hover:bg-muted/40 transition-colors group text-foreground cursor-pointer"
                    >
                      <td className="px-5 py-3.5 font-mono">
                        <Link
                          to={`/planos/${plan.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-foreground hover:text-primary transition-colors block"
                        >
                          {formatPlanNumber(plan.number, plan.revision)}
                        </Link>
                        <span className="text-[10px] text-muted-foreground font-normal">
                          {plan.planDate}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-foreground max-w-[180px] truncate">
                        {plan.customerName || "Não vinculado"}
                      </td>

                      <td className="px-4 py-3.5 text-muted-foreground max-w-[240px] truncate">
                        {plan.loadDescription || "Peça sem descrição"}
                      </td>

                      <td className="px-4 py-3.5 text-right font-data font-semibold text-foreground">
                        {formatKg(plan.grossLoadKg)}
                      </td>

                      <td className="px-4 py-3.5 text-right font-data">
                        <span
                          className={cn(
                            "font-bold text-xs",
                            (plan.utilizationRate || 0) > 85
                              ? "text-red-600 dark:text-red-400"
                              : (plan.utilizationRate || 0) > 75
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                        >
                          {formatPercent(plan.utilizationRate)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <SafetyBadge
                          status={plan.safetyStatus}
                          utilizationRate={plan.utilizationRate}
                        />
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border uppercase whitespace-nowrap",
                            plan.status === "ACTIVE" && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-500/30 dark:text-emerald-400",
                            plan.status === "DRAFT" && "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
                            plan.status === "ARCHIVED" && "bg-muted/40 text-muted-foreground/60 border-border"
                          )}
                        >
                          {plan.status === "ACTIVE"
                            ? "✓ HOMOLOGADO"
                            : plan.status === "DRAFT"
                            ? "EM ELABORAÇÃO"
                            : "ARQUIVADO"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/planos/${plan.id}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 text-xs rounded-lg transition-colors font-semibold cursor-pointer"
                          >
                            Abrir Estudo →
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
