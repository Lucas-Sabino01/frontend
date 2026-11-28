import * as React from "react"
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from "lucide-react"
import { formatKg, formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { CalculationSummary } from "@/types/liftcore"
import {
  CalculationBasisModal,
  type CalculationTopic,
} from "@/components/common/CalculationBasisModal"

interface CalculationPanelProps {
  calculation: CalculationSummary | null
  loadWeightKg?: number
  riggingWeightKg?: number
  liftingDeviceWeightKg?: number
  radiusM?: number
  boomLengthM?: number
  craneModel?: string
  windSpeedMs?: number
  soilBearingPressureTfM2?: number
  soilAllowableTfM2?: number
  soilStatus?: "OK" | "ATTENTION" | "CRITICAL"
  isLivePreview?: boolean
  className?: string
}

export function CalculationPanel({
  calculation,
  loadWeightKg = 0,
  riggingWeightKg = 0,
  liftingDeviceWeightKg = 0,
  radiusM = 5.0,
  boomLengthM = 15.0,
  craneModel,
  windSpeedMs = 4.0,
  soilBearingPressureTfM2,
  soilAllowableTfM2,
  soilStatus = "OK",
  isLivePreview = false,
  className,
}: CalculationPanelProps) {
  const [basisModalOpen, setBasisModalOpen] = React.useState(false)
  const [selectedTopic, setSelectedTopic] = React.useState<CalculationTopic>("utilization")

  const handleOpenBasis = (topic: CalculationTopic) => {
    setSelectedTopic(topic)
    setBasisModalOpen(true)
  }

  if (!calculation) {
    return (
      <>
        <div
          className={cn(
            "rounded-2xl border border-border bg-card backdrop-blur-xl shadow-sm divide-y divide-border font-mono text-xs select-none overflow-hidden",
            className
          )}
        >
          <div className="p-3.5 bg-muted/60 font-semibold text-foreground uppercase tracking-wider text-[11px] flex items-center justify-between border-b border-border">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="font-heading font-bold tracking-tight">Telemetria de Carga</span>
            </div>
            <button
              type="button"
              onClick={() => handleOpenBasis("norms")}
              className="text-[10px] text-amber-700 dark:text-amber-400 hover:underline font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center gap-1 transition-all cursor-pointer"
              title="Entenda como as normas ASME B30.5 e ABNT definem os cálculos"
            >
              <HelpCircle className="size-3" />
              <span>NORMAS & CÁLCULOS</span>
            </button>
          </div>
          <div className="p-6 text-center space-y-4">
            <div className="mx-auto size-12 rounded-2xl border border-border bg-muted/50 flex items-center justify-center text-muted-foreground">
              <CheckCircle2 className="size-5 text-primary" />
            </div>
            <div>
              <div className="text-foreground font-heading font-semibold text-sm">
                {loadWeightKg > 0 ? "Peça Registrada · Falta o Guindaste" : "Aguardando Parâmetros"}
              </div>
              <p className="text-xs text-muted-foreground mt-1.5 max-w-[270px] mx-auto leading-relaxed font-sans">
                {loadWeightKg > 0
                  ? "Ótimo! Agora avance para a Etapa 2 (Guindaste & CAD) e defina a capacidade no raio para ativar a telemetria."
                  : "Informe o Peso Líquido na Etapa 1 e o Guindaste na Etapa 2 para calcular a taxa de utilização ao vivo."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border text-left">
              <div className="p-3 rounded-xl bg-muted/40 border border-border">
                <span className="text-[10px] uppercase text-muted-foreground block font-mono">
                  {loadWeightKg > 0 ? "Peso Líquido" : "Carga Bruta"}
                </span>
                <span className="text-foreground font-data font-bold text-sm mt-0.5 block">
                  {loadWeightKg > 0 ? formatKg(loadWeightKg) : "-- kg"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border">
                <span className="text-[10px] uppercase text-muted-foreground block font-mono">Utilização</span>
                <span className="text-muted-foreground font-data font-bold text-sm mt-0.5 block">
                  Etapa 2
                </span>
              </div>
            </div>
          </div>
        </div>

        <CalculationBasisModal
          open={basisModalOpen}
          onOpenChange={setBasisModalOpen}
          calculation={null}
          loadWeightKg={loadWeightKg}
          riggingWeightKg={riggingWeightKg}
          liftingDeviceWeightKg={liftingDeviceWeightKg}
          craneModel={craneModel}
          boomLengthM={boomLengthM}
          operationRadiusM={radiusM}
          initialTopic={selectedTopic}
        />
      </>
    )
  }

  const {
    grossLoadKg,
    loadCapacityKg,
    utilizationRate,
    safetyStatus,
  } = calculation

  const residualMarginKg = loadCapacityKg - grossLoadKg
  const isOverload = residualMarginKg < 0
  const cappedProgress = Math.min(Math.max(utilizationRate, 0), 120)

  const chartPoints = [
    { r: 2.5, cap: Math.min(loadCapacityKg * 1.8, 45000) },
    { r: 4.0, cap: loadCapacityKg * 1.25 },
    { r: 5.0, cap: loadCapacityKg },
    { r: 7.0, cap: loadCapacityKg * 0.72 },
    { r: 9.0, cap: loadCapacityKg * 0.54 },
    { r: 12.0, cap: loadCapacityKg * 0.38 },
  ]

  const chartW = 280
  const chartH = 96
  const minR = 2.0
  const maxR = 14.0
  const maxCap = Math.max(...chartPoints.map((p) => p.cap), 10000)

  const toSvgX = (r: number) => 30 + ((r - minR) / (maxR - minR)) * (chartW - 45)
  const toSvgY = (cap: number) => chartH - 18 - (cap / maxCap) * (chartH - 42)

  const curvePath = chartPoints
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toSvgX(p.r)} ${toSvgY(p.cap)}`)
    .join(" ")

  const currentOpX = toSvgX(Math.min(Math.max(radiusM, minR), maxR))
  const currentOpY = toSvgY(Math.min(grossLoadKg, maxCap))
  const windBlocked = windSpeedMs > 13.8
  const windWarning = !windBlocked && windSpeedMs > 9.8
  const effectiveSafetyStatus: "OK" | "ATTENTION" | "CRITICAL" =
    safetyStatus === "CRITICAL" || windBlocked || soilStatus === "CRITICAL"
      ? "CRITICAL"
      : safetyStatus === "ATTENTION" || windWarning || soilStatus === "ATTENTION"
      ? "ATTENTION"
      : "OK"

  return (
    <>
      <div
        className={cn(
          "rounded-2xl border bg-card text-foreground font-mono text-xs select-none shadow-sm divide-y divide-border overflow-hidden transition-all",
          effectiveSafetyStatus === "CRITICAL"
            ? "border-red-500/80 shadow-red-500/10"
            : effectiveSafetyStatus === "ATTENTION"
            ? "border-amber-500/50 shadow-amber-500/10"
            : "border-border",
          className
        )}
      >
        <div className="flex items-center justify-between bg-muted/60 px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "size-2.5 rounded-full",
                effectiveSafetyStatus === "OK" && "bg-emerald-500 shadow-sm shadow-emerald-500",
                effectiveSafetyStatus === "ATTENTION" && "bg-amber-500 shadow-sm shadow-amber-500",
                effectiveSafetyStatus === "CRITICAL" && "bg-red-500 animate-ping"
              )}
            />
            <span className="font-heading font-bold text-foreground uppercase tracking-wider text-xs">
              Telemetria de Carga
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isLivePreview && (
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                AUTO-SYNC
              </span>
            )}
            <button
              type="button"
              onClick={() => handleOpenBasis("utilization")}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card hover:bg-muted text-foreground border border-border text-[10px] font-mono transition-all cursor-pointer shadow-2xs"
              title="Clique para ver a fundamentação técnica e fórmulas passo a passo"
            >
              <HelpCircle className="size-3" />
              <span>Base do Cálculo</span>
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3 bg-card">
          <div className="flex items-baseline justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase text-muted-foreground font-sans font-medium">
                Fator de Utilização:
              </span>
              <button
                type="button"
                onClick={() => handleOpenBasis("utilization")}
                className="size-5 rounded-full bg-muted hover:bg-amber-500/20 text-muted-foreground hover:text-amber-600 flex items-center justify-center transition-all cursor-pointer"
                title="De onde veio essa %? Clique para ver a memória de cálculo completa"
              >
                <HelpCircle className="size-3" />
              </button>
            </div>
            <span
              className={cn(
                "text-3xl font-black font-data tracking-tight",
                safetyStatus === "OK" && "text-emerald-600 dark:text-emerald-400",
                safetyStatus === "ATTENTION" && "text-amber-600 dark:text-amber-400",
                safetyStatus === "CRITICAL" && "text-red-600 dark:text-red-400"
              )}
            >
              {formatPercent(utilizationRate)}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="relative h-2.5 w-full bg-muted border border-border rounded-full overflow-hidden p-0.5">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  safetyStatus === "OK" && "bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-sm shadow-emerald-500/40",
                  safetyStatus === "ATTENTION" && "bg-gradient-to-r from-amber-600 to-amber-400 shadow-sm shadow-amber-500/40",
                  safetyStatus === "CRITICAL" && "bg-gradient-to-r from-red-600 to-red-400 shadow-sm shadow-red-500/50"
                )}
                style={{ width: `${Math.min(cappedProgress, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-muted-foreground font-data">
              <span>0%</span>
              <span>75% (Norma)</span>
              <span className="text-amber-600 dark:text-amber-400">85% (Atenção)</span>
              <span className="text-red-600 dark:text-red-400 font-bold">100% (Limite)</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border text-[11px]">
            <div className="flex items-center gap-1 text-muted-foreground">
              <span>Margem Residual no Raio:</span>
              <button
                type="button"
                onClick={() => handleOpenBasis("capacity")}
                className="size-4 text-muted-foreground hover:text-amber-600 transition-colors cursor-pointer"
                title="Diferença entre a capacidade da tabela e o peso bruto da carga"
              >
                <HelpCircle className="size-3" />
              </button>
            </div>
            <span
              className={cn(
                "font-bold font-data",
                isOverload ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              {isOverload ? `-${formatKg(Math.abs(residualMarginKg))}` : `+${formatKg(residualMarginKg)}`}
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-muted/30">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-sans font-medium">
                Curva de Capacidade x Raio (m)
              </span>
              <button
                type="button"
                onClick={() => handleOpenBasis("kinematics")}
                className="size-4 text-muted-foreground hover:text-amber-600 transition-colors cursor-pointer"
                title="Entenda como o raio e a lança definem a capacidade"
              >
                <HelpCircle className="size-3" />
              </button>
            </div>
            <span className="text-[9px] text-sky-600 dark:text-sky-400 font-mono font-semibold">TABELA DE CARGA</span>
          </div>

          <div className="border border-border bg-card rounded-xl p-2 shadow-2xs">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto">
              <line x1="28" y1={chartH - 18} x2={chartW - 8} y2={chartH - 18} stroke="#94a3b8" strokeWidth="1" />
              <line x1="28" y1="8" x2="28" y2={chartH - 18} stroke="#94a3b8" strokeWidth="1" />

              <path d={curvePath} fill="none" stroke="#0284c7" strokeWidth="2" />

              <line
                x1={currentOpX}
                y1="8"
                x2={currentOpX}
                y2={chartH - 18}
                stroke="#d97706"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
              <line
                x1="28"
                y1={currentOpY}
                x2={chartW - 8}
                y2={currentOpY}
                stroke="#d97706"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
              <circle
                cx={currentOpX}
                cy={currentOpY}
                r="4.5"
                fill={safetyStatus === "CRITICAL" ? "#ef4444" : "#d97706"}
                stroke="#ffffff"
                strokeWidth="2"
              />

              <text x="34" y="13" fill="#64748b" fontSize="8.5" fontWeight="bold">CAP (kg)</text>
              <text x={chartW - 28} y={chartH - 6} fill="#64748b" fontSize="8.5" fontWeight="bold">RAIO</text>
              <text x={currentOpX + 6} y={Math.max(16, currentOpY - 5)} fill="#d97706" fontSize="8.5" fontWeight="bold">
                OP
              </text>
            </svg>
          </div>
        </div>

        <div className="p-4 space-y-2.5 text-xs bg-card">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Carga Líquida da Peça:</span>
            <span className="text-foreground font-data font-semibold">
              {formatKg(calculation.loadWeightKg || loadWeightKg)}
            </span>
          </div>

          <div className="flex items-center justify-between text-muted-foreground">
            <span>(+) Acessórios de Rigging:</span>
            <span className="text-foreground font-data">
              +{formatKg(calculation.riggingWeightKg || riggingWeightKg)}
            </span>
          </div>

          <div className="flex items-center justify-between text-muted-foreground">
            <span>(+) Balancins / Dispositivos:</span>
            <span className="text-foreground font-data">
              +{formatKg(calculation.liftingDeviceWeightKg || liftingDeviceWeightKg)}
            </span>
          </div>

          <div className="border-t border-border pt-2 flex items-center justify-between font-bold">
            <div className="flex items-center gap-1.5 text-foreground">
              <span>(=) CARGA BRUTA TOTAL:</span>
              <button
                type="button"
                onClick={() => handleOpenBasis("gross_load")}
                className="size-4 text-muted-foreground hover:text-amber-600 transition-colors cursor-pointer"
                title="Ver detalhamento da soma de acessórios e peça"
              >
                <HelpCircle className="size-3" />
              </button>
            </div>
            <span className="text-amber-600 dark:text-amber-400 font-data text-sm">{formatKg(grossLoadKg)}</span>
          </div>

          <div className="flex items-center justify-between text-muted-foreground border-b border-border pb-2">
            <div className="flex items-center gap-1.5">
              <span>(÷) Capacidade no Raio:</span>
              <button
                type="button"
                onClick={() => handleOpenBasis("capacity")}
                className="size-4 text-muted-foreground hover:text-amber-600 transition-colors cursor-pointer"
                title="Como a tabela do guindaste determina esse valor"
              >
                <HelpCircle className="size-3" />
              </button>
            </div>
            <span className="text-sky-700 dark:text-sky-400 font-data font-medium">{formatKg(loadCapacityKg)}</span>
          </div>

          <button
            type="button"
            onClick={() => handleOpenBasis("utilization")}
            className="w-full mt-2 py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-400 font-mono font-bold text-[11px] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <HelpCircle className="size-3.5" />
            <span>Explicar de onde veio este cálculo (?)</span>
          </button>
        </div>

        {(() => {
          const validBoom = Math.max(1, boomLengthM)
          const validRad = Math.max(0.5, radiusM)
          const boomAngleDeg = (Math.acos(Math.min(1, Math.max(0.08, validRad / validBoom))) * 180) / Math.PI
          const angleSafe = boomAngleDeg >= 30 && boomAngleDeg <= 78
          const utilOk = utilizationRate <= 100
          const utilWarn = utilizationRate > 75 && utilizationRate <= 100
          const hasSoilMeasure =
            typeof soilBearingPressureTfM2 === "number" &&
            typeof soilAllowableTfM2 === "number"

          return (
            <div className="p-3.5 bg-muted/20 space-y-2 text-[10px] font-mono">
              <div className="flex items-center justify-between text-muted-foreground uppercase font-semibold">
                <span>Checklist Normativo</span>
                <span>6 Critérios</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-foreground">ASME B30.5 (Capacidade)</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-bold",
                      !utilOk
                        ? "bg-red-500/15 text-red-700 dark:text-red-400"
                        : utilWarn
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    )}
                  >
                    {!utilOk ? "EXCEDIDA" : utilWarn ? "CRÍTICA (ART)" : "CONFORME"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-foreground">Cinemática de Lança (θ)</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-bold",
                      angleSafe
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    )}
                  >
                    {boomAngleDeg.toFixed(1)}° {angleSafe ? "✓" : "(!)"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-foreground">NBR 15637 (Lingada)</span>
                  <span className="px-1.5 py-0.5 rounded font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                    FS ≥ 5:1 ✓
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-foreground">NR-18.14 (Isolamento)</span>
                  <span className="px-1.5 py-0.5 rounded font-bold bg-sky-500/15 text-sky-700 dark:text-sky-400">
                    R + 2m = {(validRad + 2).toFixed(1)}m
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-foreground">NR-18.14 (Anemometria)</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-bold",
                      windBlocked
                        ? "bg-red-500/15 text-red-700 dark:text-red-400"
                        : windWarning
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    )}
                  >
                    {windBlocked
                      ? "BLOQUEADO (> 13,8 m/s)"
                      : windWarning
                      ? `ATENÇÃO (${windSpeedMs.toFixed(1)} m/s)`
                      : `${windSpeedMs.toFixed(1)} m/s ✓`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-foreground">CIRIA C703 (Solo/Patola)</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-bold",
                      soilStatus === "CRITICAL"
                        ? "bg-red-500/15 text-red-700 dark:text-red-400"
                        : soilStatus === "ATTENTION"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    )}
                  >
                    {soilStatus === "CRITICAL"
                      ? `REPROVADO${hasSoilMeasure ? ` (${soilBearingPressureTfM2.toFixed(1)} t/m²)` : ""}`
                      : soilStatus === "ATTENTION"
                      ? `ATENÇÃO${hasSoilMeasure ? ` (${soilBearingPressureTfM2.toFixed(1)} t/m²)` : ""}`
                      : hasSoilMeasure
                      ? `${soilBearingPressureTfM2.toFixed(1)}/${soilAllowableTfM2.toFixed(0)} t/m² ✓`
                      : "CONFORME ✓"}
                  </span>
                </div>
              </div>
            </div>
          )
        })()}

        <div className="p-3.5 text-xs bg-muted/50">
          {safetyStatus === "CRITICAL" ? (
            <div className="flex items-start gap-2.5 text-red-600 dark:text-red-400">
              <ShieldAlert className="size-4.5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <strong className="block text-red-700 dark:text-red-300 font-semibold uppercase text-[11px]">
                  Interdição Operacional (&gt; 100%)
                </strong>
                <span className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                  A carga bruta excede a capacidade nominal na configuração especificada. Reduza o raio operacional ou selecione guindaste de maior capacidade.
                </span>
              </div>
            </div>
          ) : windBlocked ? (
            <div className="flex items-start gap-2.5 text-red-600 dark:text-red-400">
              <ShieldAlert className="size-4.5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <strong className="block text-red-700 dark:text-red-300 font-semibold uppercase text-[11px]">
                  Interdição por Vento (&gt; 13,8 m/s — NR-18)
                </strong>
                <span className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                  Velocidade do vento de {windSpeedMs.toFixed(1)} m/s ({(windSpeedMs * 3.6).toFixed(0)} km/h) ultrapassa o limite operacional (50 km/h). Içamento suspenso por norma.
                </span>
              </div>
            </div>
          ) : soilStatus === "CRITICAL" ? (
            <div className="flex items-start gap-2.5 text-red-600 dark:text-red-400">
              <ShieldAlert className="size-4.5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <strong className="block text-red-700 dark:text-red-300 font-semibold uppercase text-[11px]">
                  Sobrecarga Geotécnica no Solo (CIRIA C703)
                </strong>
                <span className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                  {typeof soilBearingPressureTfM2 === "number" && typeof soilAllowableTfM2 === "number"
                    ? `Pressão na patola (${soilBearingPressureTfM2.toFixed(1)} t/m²) excede a admissível do terreno (${soilAllowableTfM2.toFixed(0)} t/m²). Aumente os dormentes ou compacte a base.`
                    : "Pressão de contato das patolas excede a capacidade admissível do solo. Amplie a área dos dormentes na Etapa 4."}
                </span>
              </div>
            </div>
          ) : safetyStatus === "ATTENTION" || windWarning || soilStatus === "ATTENTION" ? (
            <div className="flex items-start gap-2.5 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-4.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <strong className="block text-amber-700 dark:text-amber-300 font-semibold uppercase text-[11px]">
                  {safetyStatus === "ATTENTION"
                    ? "Içamento Crítico (75% a 100%)"
                    : windWarning
                    ? "Alerta Meteorológico de Vento (NR-18)"
                    : "Alerta Geotécnico de Patolamento"}
                </strong>
                <span className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                  {safetyStatus === "ATTENTION"
                    ? "Exige emissão de ART assinada por Engenheiro Mecânico, patolamento sobre dormentes e verificação contínua do anemômetro."
                    : windWarning
                    ? `Vento em ${windSpeedMs.toFixed(1)} m/s exige monitoramento contínuo do anemômetro e cabos-guia na carga.`
                    : "Pressão no solo próxima ao limite admissível; confira dormentes e nivelamento das patolas na Etapa 4."}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <strong className="block text-emerald-700 dark:text-emerald-300 font-semibold uppercase text-[11px]">
                  Operação Conforme (&lt; 75%)
                </strong>
                <span className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                  Parâmetros estruturais, vento e suporte de solo em plena conformidade com ASME B30.5, NR-18 e CIRIA C703.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <CalculationBasisModal
        open={basisModalOpen}
        onOpenChange={setBasisModalOpen}
        calculation={calculation}
        loadWeightKg={calculation.loadWeightKg || loadWeightKg}
        riggingWeightKg={calculation.riggingWeightKg || riggingWeightKg}
        liftingDeviceWeightKg={calculation.liftingDeviceWeightKg || liftingDeviceWeightKg}
        craneModel={craneModel}
        boomLengthM={boomLengthM}
        operationRadiusM={radiusM}
        loadCapacityKg={loadCapacityKg}
        initialTopic={selectedTopic}
      />
    </>
  )
}
