import * as React from "react"
import { Link } from "react-router"
import {
  AlertTriangle,
  ArrowRight,
  Download,
  FileSpreadsheet,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  Search,
  X,
} from "lucide-react"
import { planService } from "@/services/planService"
import { formatKg, formatPercent, formatPlanNumber } from "@/lib/format"
import { PLAN_STATUS_META } from "@/lib/domain"
import { SafetyBadge } from "@/components/common/SafetyBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePermission } from "@/store/authStore"
import type { PlanStatus, RiggingPlanSummary } from "@/types/liftcore"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function PlansListPage() {
  const [plans, setPlans] = React.useState<RiggingPlanSummary[]>([])
  const [loading, setLoading] = React.useState(true)
  const [searchTerm, setSearchTerm] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<PlanStatus | "ALL">("ALL")
  const [onlyCritical, setOnlyCritical] = React.useState(false)
  const canCreate = usePermission("plan:create")

  const loadPlans = React.useCallback(async () => {
    try {
      setLoading(true)
      const data = await planService.list()
      setPlans(data)
    } catch {
      toast.error("Erro ao carregar lista de Planos de Rigging.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadPlans()
  }, [loadPlans])

  const filteredPlans = React.useMemo(() => {
    return plans.filter((p) => {
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter
      const matchesCritical =
        !onlyCritical ||
        p.utilizationRate > 75 ||
        p.safetyStatus === "CRITICAL" ||
        p.safetyStatus === "ATTENTION"
      const term = searchTerm.toLowerCase().trim()
      const matchesSearch =
        !term ||
        String(p.number).includes(term) ||
        p.customerName.toLowerCase().includes(term) ||
        p.loadDescription.toLowerCase().includes(term)
      return matchesStatus && matchesCritical && matchesSearch
    })
  }, [plans, statusFilter, onlyCritical, searchTerm])

  const totalWeightKg = plans.reduce((acc, p) => acc + (p.grossLoadKg || 0), 0)
  const totalWeightT = totalWeightKg / 1000
  const criticalCount = plans.filter((p) => p.utilizationRate > 75 || p.safetyStatus === "CRITICAL").length
  const activeCount = plans.filter((p) => p.status === "ACTIVE").length
  const draftCount = plans.filter((p) => p.status === "DRAFT").length

  const exportCSV = () => {
    if (filteredPlans.length === 0) {
      toast.warning("Nenhum plano para exportar com os filtros atuais.")
      return
    }
    const headers = [
      "Numero_Plano",
      "Revisao",
      "Data_Plano",
      "Cliente",
      "Descricao_Carga",
      "Carga_Bruta_Kg",
      "Taxa_Utilizacao_Pct",
      "Status_Seguranca",
      "Status_Documental",
    ]
    const rows = filteredPlans.map((p) => [
      p.number,
      p.revision,
      p.planDate,
      `"${p.customerName.replace(/"/g, '""')}"`,
      `"${p.loadDescription.replace(/"/g, '""')}"`,
      p.grossLoadKg,
      p.utilizationRate,
      p.safetyStatus,
      p.status,
    ])
    const csvContent = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n")
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `relatorio-planos-rigging-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Relatório CSV de planos de rigging exportado com sucesso.")
  }

  return (
    <div className="space-y-7 max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
              <Layers className="size-4" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Planos de Rigging
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Repositório central de estudos técnicos, memórias de cálculo e pranchas ABNT.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCSV}
            className="border-border bg-card hover:bg-muted text-foreground text-xs h-9 px-3.5 rounded-xl shadow-xs transition-all"
            title="Exportar dados filtrados para planilha CSV"
          >
            <Download className="size-3.5 mr-1.5 text-primary" />
            <span className="hidden sm:inline">Exportar Planilha</span>
            <span className="sm:hidden">CSV</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadPlans}
            disabled={loading}
            className="border-border bg-card hover:bg-muted text-foreground text-xs h-9 px-3.5 rounded-xl shadow-xs transition-all"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5 text-muted-foreground", loading && "animate-spin text-primary")} />
            Sincronizar
          </Button>

          {canCreate && (
            <Link to="/planos/novo">
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs h-9 px-4 rounded-xl shadow-xs transition-all"
              >
                <Plus className="size-4 mr-1.5" />
                Novo Plano
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between hover:border-primary/40 transition-all">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground font-semibold block">
              Total de Estudos
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-data font-bold text-2xl text-foreground">{plans.length}</span>
              <span className="text-xs text-muted-foreground">planos</span>
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-muted border border-border text-foreground">
            <FileSpreadsheet className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between hover:border-primary/40 transition-all">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-primary font-semibold block">
              Massa Total Analisada
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-data font-bold text-2xl text-primary">{totalWeightT.toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">toneladas</span>
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
            <Scale className="size-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between hover:border-primary/40 transition-all">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold block">
              Liberados em Obra
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-data font-bold text-2xl text-emerald-600 dark:text-emerald-400">{activeCount}</span>
              <span className="text-xs text-muted-foreground">ativos</span>
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
            <Layers className="size-5" />
          </div>
        </div>

        <div
          className={cn(
            "rounded-2xl border p-4 shadow-xs flex items-center justify-between transition-all bg-card",
            criticalCount > 0
              ? "border-amber-300 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20"
              : "border-border"
          )}
        >
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground font-semibold block">
              Regime Crítico (&gt;75%)
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={cn(
                  "font-data font-bold text-2xl",
                  criticalCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {criticalCount}
              </span>
              <span className="text-xs text-muted-foreground">em alta atenção</span>
            </div>
          </div>
          <div
            className={cn(
              "flex size-10 items-center justify-center rounded-xl border",
              criticalCount > 0
                ? "bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-400"
                : "bg-muted border-border text-muted-foreground"
            )}
          >
            <AlertTriangle className="size-5" />
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 bg-card p-3 rounded-2xl border border-border shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por número, cliente ou carga..."
            className="pl-10 pr-9 bg-background border-input focus:border-primary text-foreground placeholder:text-muted-foreground text-xs h-10 rounded-xl"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setOnlyCritical((v) => !v)}
            className={cn(
              "px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer",
              onlyCritical
                ? "bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300 shadow-xs"
                : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-input"
            )}
            title="Filtrar içamentos com taxa de utilização > 75%"
          >
            <AlertTriangle className={cn("size-3.5", onlyCritical ? "text-amber-600 dark:text-amber-400 animate-pulse" : "text-muted-foreground")} />
            <span>Críticos (&gt;75%)</span>
            {criticalCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-md bg-amber-200 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono text-[10px]">
                {criticalCount}
              </span>
            )}
          </button>

          <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border text-xs">
            {(
              [
                { id: "ALL", label: "Todos", count: plans.length },
                { id: "ACTIVE", label: "Ativos", count: activeCount },
                { id: "DRAFT", label: "Rascunhos", count: draftCount },
                { id: "ARCHIVED", label: "Arquivados", count: plans.length - activeCount - draftCount },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id as PlanStatus | "ALL")}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer",
                  statusFilter === st.id
                    ? "bg-card text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{st.label}</span>
                <span
                  className={cn(
                    "text-[10px] font-mono px-1.5 py-0.2 rounded-md",
                    statusFilter === st.id
                      ? "bg-primary/10 text-primary font-bold"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {st.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-[10px] uppercase font-mono font-semibold text-muted-foreground border-b border-border">
              <tr>
                <th className="px-5 py-3.5">Plano / Revisão</th>
                <th className="px-4 py-3.5">Contratante / Obra</th>
                <th className="px-4 py-3.5">Descrição da Carga</th>
                <th className="px-4 py-3.5 text-right">Carga Bruta</th>
                <th className="px-4 py-3.5 text-right">Utilização</th>
                <th className="px-4 py-3.5 text-center">Diagnóstico</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredPlans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-muted-foreground">
                    <div className="max-w-xs mx-auto flex flex-col items-center">
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-muted border border-border text-muted-foreground mb-3">
                        <FileSpreadsheet className="size-7" />
                      </div>
                      <p className="font-heading font-semibold text-foreground text-sm">
                        Nenhum plano encontrado
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 mb-4">
                        {searchTerm || statusFilter !== "ALL" || onlyCritical
                          ? "Não há planos com os critérios de busca selecionados."
                          : "Comece cadastrando seu primeiro plano de rigging técnico."}
                      </p>
                      {canCreate && (
                        <Link to="/planos/novo">
                          <Button
                            size="sm"
                            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs h-9 px-4 rounded-xl shadow-xs"
                          >
                            <Plus className="size-4 mr-1.5" />
                            Novo Plano de Rigging
                          </Button>
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPlans.map((plan) => {
                  const statusMeta = PLAN_STATUS_META[plan.status] || PLAN_STATUS_META.DRAFT
                  return (
                    <tr
                      key={plan.id}
                      className="hover:bg-muted/30 transition-colors group text-foreground"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/planos/${plan.id}`}
                          className="font-data font-bold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 text-sm"
                        >
                          {formatPlanNumber(plan.number, plan.revision)}
                        </Link>
                        <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                          {plan.planDate}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-foreground max-w-xs truncate">
                        <div className="truncate font-semibold">{plan.customerName}</div>
                      </td>

                      <td className="px-4 py-3.5 text-muted-foreground max-w-sm truncate text-xs">
                        {plan.loadDescription}
                      </td>

                      <td className="px-4 py-3.5 text-right font-data font-bold text-foreground text-sm">
                        {formatKg(plan.grossLoadKg)}
                      </td>

                      <td className="px-4 py-3.5 text-right font-data">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "font-bold text-sm",
                              plan.utilizationRate > 85
                                ? "text-red-600 dark:text-red-400"
                                : plan.utilizationRate > 75
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            )}
                          >
                            {formatPercent(plan.utilizationRate)}
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                plan.utilizationRate > 85
                                  ? "bg-red-500"
                                  : plan.utilizationRate > 75
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              )}
                              style={{ width: `${Math.min(100, plan.utilizationRate)}%` }}
                            />
                          </div>
                        </div>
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
                            "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border uppercase",
                            plan.status === "ACTIVE" && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-emerald-400",
                            plan.status === "DRAFT" && "bg-muted text-muted-foreground border-border",
                            plan.status === "ARCHIVED" && "bg-muted/40 text-muted-foreground/60 border-border"
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={`/planos/${plan.id}`}>
                            <Button
                              variant="outline"
                              size="xs"
                              className="border-border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground text-xs rounded-xl transition-all h-8 px-3 shadow-xs"
                            >
                              Workspace
                              <ArrowRight className="size-3 ml-1" />
                            </Button>
                          </Link>
                        </div>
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
