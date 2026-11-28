import * as React from "react"
import { ShieldCheck, AlertTriangle, AlertOctagon, HelpCircle, ChevronDown, ChevronUp } from "lucide-react"
import { formatKg, formatPercent } from "@/lib/format"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  SOIL_CAPACITIES,
  MAT_OPTIONS,
  QUADRANT_OPTIONS,
  calculateOutriggerPhysics,
  type SlewingQuadrant,
} from "@/lib/outrigger"
import { cn } from "@/lib/utils"

export type { SlewingQuadrant }

export interface OutriggerPressurePanelProps {
  grossLoadKg: number
  operationRadiusM: number
  boomLengthM: number
  craneModel?: string
  craneCapacityKg?: number
  soilId?: string
  onSoilChange?: (soilId: string) => void
  matId?: string
  onMatChange?: (matId: string) => void
  quadrant?: SlewingQuadrant
  onQuadrantChange?: (quadrant: SlewingQuadrant) => void
  className?: string
}

export function OutriggerPressurePanel({
  grossLoadKg,
  operationRadiusM,
  craneModel = "Guindaste Telescópico",
  craneCapacityKg = 45000,
  soilId,
  onSoilChange,
  matId,
  onMatChange,
  quadrant: controlledQuadrant,
  onQuadrantChange,
  className,
}: OutriggerPressurePanelProps) {
  const [internalSoilId, setInternalSoilId] = React.useState<string>("compacted_gravel")
  const [internalMatId, setInternalMatId] = React.useState<string>("timber_12")
  const [internalQuadrant, setInternalQuadrant] = React.useState<SlewingQuadrant>("right")
  const [showFormula, setShowFormula] = React.useState<boolean>(false)

  const selectedSoilId = soilId ?? internalSoilId
  const selectedMatId = matId ?? internalMatId
  const quadrant = controlledQuadrant ?? internalQuadrant

  const handleSoilChange = (v: string) => {
    setInternalSoilId(v)
    onSoilChange?.(v)
  }

  const handleMatChange = (v: string) => {
    setInternalMatId(v)
    onMatChange?.(v)
  }

  const handleQuadrantChange = (v: SlewingQuadrant) => {
    setInternalQuadrant(v)
    onQuadrantChange?.(v)
  }

  const soil = SOIL_CAPACITIES.find((s) => s.id === selectedSoilId) || SOIL_CAPACITIES[2]
  const mat = MAT_OPTIONS.find((m) => m.id === selectedMatId) || MAT_OPTIONS[2]

  const calculations = React.useMemo(
    () =>
      calculateOutriggerPhysics({
        grossLoadKg,
        operationRadiusM,
        craneCapacityKg,
        soilId: selectedSoilId,
        matId: selectedMatId,
        quadrant,
      }),
    [grossLoadKg, operationRadiusM, craneCapacityKg, selectedSoilId, selectedMatId, quadrant]
  )

  const customCraneWeightKg = calculations.craneWeightKg
  const craneWeightT = calculations.craneWeightT
  const grossLoadT = calculations.grossLoadT
  const totalMassT = calculations.totalMassT

  const isCriticalDE = calculations.rDE === calculations.maxReactionT
  const isCriticalDD = calculations.rDD === calculations.maxReactionT
  const isCriticalTE = calculations.rTE === calculations.maxReactionT
  const isCriticalTD = calculations.rTD === calculations.maxReactionT

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card shadow-xs overflow-hidden text-xs",
        className
      )}
    >
      <div className="px-5 py-3.5 bg-muted/40 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "flex size-7 items-center justify-center rounded-lg border",
              calculations.status === "CRITICAL"
                ? "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
                : calculations.status === "ATTENTION"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
            )}
          >
            <ShieldCheck className="size-4" />
          </div>
          <div>
            <span className="font-heading font-bold text-foreground uppercase tracking-wide text-xs">
              03. Reações de Patolamento &amp; Pressão no Solo
            </span>
            <span className="text-[11px] text-muted-foreground font-mono ml-2">
              ({craneModel} · CIRIA C703 · NBR 15637)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/40 text-[10px] font-mono font-bold flex items-center gap-1 hover:opacity-90 transition-opacity cursor-pointer"
            title="Ver passo a passo de onde vêm os números de reação de patola e pressão no solo"
          >
            <HelpCircle className="size-3" />
            <span>Como é calculado (?)</span>
            {showFormula ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </button>
          <span
            className={cn(
              "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border uppercase",
              calculations.status === "OK" && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-emerald-400",
              calculations.status === "ATTENTION" && "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:border-amber-500/40 dark:text-amber-400",
              calculations.status === "CRITICAL" && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:border-red-500/50 dark:text-red-400 animate-pulse"
            )}
          >
            {calculations.status === "OK" && "Solo Aprovado"}
            {calculations.status === "ATTENTION" && "Alerta de Pressão"}
            {calculations.status === "CRITICAL" && "Requer Pranchamento Maior"}
          </span>
        </div>
      </div>

      {showFormula && (
        <div className="px-5 py-4 bg-amber-50/70 dark:bg-amber-950/20 border-b border-border space-y-3 text-xs animate-in fade-in-50 duration-150">
          <div className="font-heading font-bold text-foreground flex items-center justify-between flex-wrap gap-2">
            <span>Memória de Cálculo Geotécnica Passo a Passo (Método CIRIA C703 / ASME B30.5)</span>
            <span className="text-[10px] font-mono text-muted-foreground">Equilíbrio Estático Vertical: P1 + P2 + P3 + P4 = Massa Total</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 font-mono text-[11px]">
            <div className="p-2.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">1. MASSA TOTAL (W)</span>
              <p className="text-foreground font-bold">
                {craneWeightT.toFixed(2)} t + {grossLoadT.toFixed(3)} t = {totalMassT.toFixed(3)} t
              </p>
              <span className="text-[10px] text-muted-foreground font-sans block">
                Tara operacional estimada do guindaste (85% Cap. Nom., mín. 32t) + Carga Bruta suspensa.
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">2. REAÇÃO CRÍTICA (Rmáx)</span>
              <p className="text-foreground font-bold">
                {((calculations.maxReactionT / totalMassT) * 100).toFixed(1)}% × {totalMassT.toFixed(2)} t = {calculations.maxReactionT.toFixed(2)} t
              </p>
              <span className="text-[10px] text-muted-foreground font-sans block">
                Concentração por momento de tombamento (R = {operationRadiusM.toFixed(1)} m) na patola crítica.
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">3. PRESSÃO ATUANTE (σ)</span>
              <p className="text-foreground font-bold">
                {calculations.maxReactionT.toFixed(2)} t ÷ {mat.areaM2.toFixed(2)} m² = {calculations.groundPressureTPerM2.toFixed(2)} t/m²
              </p>
              <span className="text-[10px] text-muted-foreground font-sans block">
                Força da patola dividida pela área do pranchão ({mat.sideM.toFixed(2)} × {mat.sideM.toFixed(2)} m).
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold block">4. TAXA DO SOLO (%)</span>
              <p className="text-foreground font-bold">
                ({calculations.groundPressureTPerM2.toFixed(2)} ÷ {soil.capacityTonsPerM2.toFixed(1)}) × 100 = {formatPercent(calculations.utilizationRate)}
              </p>
              <span className="text-[10px] text-muted-foreground font-sans block">
                Razão entre pressão atuante e resistência tabelada do solo (σ adm).
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label className="text-[11px] font-semibold text-foreground">Capacidade do Solo (σ adm)</Label>
            <Select
              value={selectedSoilId}
              onValueChange={(v) => v && handleSoilChange(v)}
              items={SOIL_CAPACITIES.map((s) => ({ value: s.id, label: s.label }))}
            >
              <SelectTrigger className="mt-1.5 w-full bg-background border-input text-foreground text-xs h-10 rounded-xl focus:border-primary">
                <SelectValue>{soil.label}</SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                <SelectGroup>
                  {SOIL_CAPACITIES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground mt-1 truncate">{soil.description}</p>
          </div>

          <div>
            <Label className="text-[11px] font-semibold text-foreground">Dimensão dos Pranchões (Área)</Label>
            <Select
              value={selectedMatId}
              onValueChange={(v) => v && handleMatChange(v)}
              items={MAT_OPTIONS.map((m) => ({ value: m.id, label: m.label }))}
            >
              <SelectTrigger className="mt-1.5 w-full bg-background border-input text-foreground text-xs h-10 rounded-xl focus:border-primary">
                <SelectValue>{mat.label}</SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                <SelectGroup>
                  {MAT_OPTIONS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground mt-1 truncate">{mat.type}</p>
          </div>

          <div>
            <Label className="text-[11px] font-semibold text-foreground">Posição da Lança (Quadrante de Giro)</Label>
            <Select
              value={quadrant}
              onValueChange={(v) => v && handleQuadrantChange(v as SlewingQuadrant)}
              items={QUADRANT_OPTIONS}
            >
              <SelectTrigger className="mt-1.5 w-full bg-background border-input text-foreground text-xs h-10 rounded-xl focus:border-primary">
                <SelectValue>{QUADRANT_OPTIONS.find((q) => q.value === quadrant)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                <SelectGroup>
                  {QUADRANT_OPTIONS.map((q) => (
                    <SelectItem key={q.value} value={q.value}>
                      {q.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground mt-1 truncate">Direção do tombamento da carga</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-2">
          <div className="lg:col-span-7 rounded-xl border border-border bg-muted/20 p-3 relative">
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 flex justify-between">
              <span>Distribuição de Cargas nos Estabilizadores (Reações P1..P4)</span>
              <span>Cabine ⮝</span>
            </div>

            <div className="relative w-full aspect-16/9 max-h-56 flex items-center justify-center">
              <svg viewBox="0 0 400 240" className="w-full h-full select-none">
                <line x1="200" y1="20" x2="200" y2="220" className="stroke-muted-foreground/30" strokeDasharray="4 3" strokeWidth="1" />
                <line x1="40" y1="120" x2="360" y2="120" className="stroke-muted-foreground/30" strokeDasharray="4 3" strokeWidth="1" />

                <rect x="165" y="45" width="70" height="150" rx="4" className="fill-muted stroke-border" strokeWidth="1.5" />
                <path d="M 168 50 L 190 35 L 210 35 L 232 50 Z" className="fill-muted-foreground/20 stroke-border" strokeWidth="1" />
                <polygon points="175,50 192,38 208,38 225,50" fill="#0284c7" fillOpacity="0.25" stroke="#0284c7" strokeWidth="0.75" />

                <circle cx="200" cy="130" r="26" className="fill-background stroke-primary" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx="200" cy="130" r="8" className="fill-primary" />

                {quadrant === "right" && (
                  <g>
                    <line x1="200" y1="130" x2="330" y2="130" stroke="#f59e0b" strokeWidth="3" />
                    <polygon points="330,124 344,130 330,136" fill="#f59e0b" />
                    <text x="250" y="118" fill="#f59e0b" fontSize="9" fontWeight="bold">Lança (R={operationRadiusM.toFixed(1)}m)</text>
                  </g>
                )}
                {quadrant === "left" && (
                  <g>
                    <line x1="200" y1="130" x2="70" y2="130" stroke="#f59e0b" strokeWidth="3" />
                    <polygon points="70,124 56,130 70,136" fill="#f59e0b" />
                    <text x="75" y="118" fill="#f59e0b" fontSize="9" fontWeight="bold">Lança (R={operationRadiusM.toFixed(1)}m)</text>
                  </g>
                )}
                {quadrant === "rear" && (
                  <g>
                    <line x1="200" y1="130" x2="200" y2="225" stroke="#f59e0b" strokeWidth="3" />
                    <polygon points="194,220 200,234 206,220" fill="#f59e0b" />
                    <text x="208" y="222" fill="#f59e0b" fontSize="9" fontWeight="bold">Lança Traseira</text>
                  </g>
                )}
                {quadrant === "front" && (
                  <g>
                    <line x1="200" y1="130" x2="200" y2="25" stroke="#f59e0b" strokeWidth="3" />
                    <polygon points="194,28 200,14 206,28" fill="#f59e0b" />
                    <text x="208" y="26" fill="#f59e0b" fontSize="9" fontWeight="bold">Lança Frontal</text>
                  </g>
                )}

                <line x1="165" y1="75" x2="90" y2="75" className="stroke-muted-foreground/60" strokeWidth="4" />
                <line x1="235" y1="75" x2="310" y2="75" className="stroke-muted-foreground/60" strokeWidth="4" />
                <line x1="165" y1="180" x2="90" y2="180" className="stroke-muted-foreground/60" strokeWidth="4" />
                <line x1="235" y1="180" x2="310" y2="180" className="stroke-muted-foreground/60" strokeWidth="4" />

                <g>
                  <rect
                    x="65"
                    y="55"
                    width="44"
                    height="40"
                    rx="4"
                    className={isCriticalDE ? "fill-red-100 dark:fill-red-950 stroke-red-500" : "fill-background stroke-border"}
                    strokeWidth={isCriticalDE ? 2 : 1}
                  />
                  <text x="87" y="70" textAnchor="middle" className="fill-muted-foreground" fontSize="8" fontWeight="bold">DE (P1)</text>
                  <text
                    x="87"
                    y="86"
                    textAnchor="middle"
                    className={isCriticalDE ? "fill-red-600 dark:fill-red-400 font-bold" : "fill-foreground font-semibold"}
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {calculations.rDE.toFixed(1)}t
                  </text>
                </g>

                <g>
                  <rect
                    x="290"
                    y="55"
                    width="44"
                    height="40"
                    rx="4"
                    className={isCriticalDD ? "fill-red-100 dark:fill-red-950 stroke-red-500" : "fill-background stroke-border"}
                    strokeWidth={isCriticalDD ? 2 : 1}
                  />
                  <text x="312" y="70" textAnchor="middle" className="fill-muted-foreground" fontSize="8" fontWeight="bold">DD (P2)</text>
                  <text
                    x="312"
                    y="86"
                    textAnchor="middle"
                    className={isCriticalDD ? "fill-red-600 dark:fill-red-400 font-bold" : "fill-foreground font-semibold"}
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {calculations.rDD.toFixed(1)}t
                  </text>
                </g>

                <g>
                  <rect
                    x="65"
                    y="160"
                    width="44"
                    height="40"
                    rx="4"
                    className={isCriticalTE ? "fill-red-100 dark:fill-red-950 stroke-red-500" : "fill-background stroke-border"}
                    strokeWidth={isCriticalTE ? 2 : 1}
                  />
                  <text x="87" y="175" textAnchor="middle" className="fill-muted-foreground" fontSize="8" fontWeight="bold">TE (P3)</text>
                  <text
                    x="87"
                    y="191"
                    textAnchor="middle"
                    className={isCriticalTE ? "fill-red-600 dark:fill-red-400 font-bold" : "fill-foreground font-semibold"}
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {calculations.rTE.toFixed(1)}t
                  </text>
                </g>

                <g>
                  <rect
                    x="290"
                    y="160"
                    width="44"
                    height="40"
                    rx="4"
                    className={isCriticalTD ? "fill-red-100 dark:fill-red-950 stroke-red-500" : "fill-background stroke-border"}
                    strokeWidth={isCriticalTD ? 2 : 1}
                  />
                  <text x="312" y="175" textAnchor="middle" className="fill-muted-foreground" fontSize="8" fontWeight="bold">TD (P4)</text>
                  <text
                    x="312"
                    y="191"
                    textAnchor="middle"
                    className={isCriticalTD ? "fill-red-600 dark:fill-red-400 font-bold" : "fill-foreground font-semibold"}
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {calculations.rTD.toFixed(1)}t
                  </text>
                </g>

                <text x="200" y="235" textAnchor="middle" className="fill-muted-foreground" fontSize="9">
                  Apoio Crítico:{" "}
                  {isCriticalTD ? "TD (Traseira Direita)" : isCriticalTE ? "TE (Traseira Esquerda)" : isCriticalDD ? "DD (Dianteira Direita)" : "DE (Dianteira Esquerda)"}
                </text>
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="p-4 bg-background border border-border rounded-xl space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-muted-foreground">Reação Máxima de Patola</span>
                <span className="font-data font-bold text-base text-foreground">
                  {calculations.maxReactionT.toFixed(2)} t
                </span>
              </div>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="text-[11px] font-semibold text-muted-foreground">Área de Contato do Dormente</span>
                <span className="font-data text-foreground font-bold">{mat.areaM2.toFixed(2)} m² ({mat.sideM}x{mat.sideM}m)</span>
              </div>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="text-[11px] font-semibold text-muted-foreground">Pressão Atuante no Solo</span>
                <span
                  className={cn(
                    "font-data font-bold text-base",
                    calculations.status === "OK" && "text-emerald-600 dark:text-emerald-400",
                    calculations.status === "ATTENTION" && "text-amber-600 dark:text-amber-400",
                    calculations.status === "CRITICAL" && "text-red-600 dark:text-red-400"
                  )}
                >
                  {calculations.groundPressureTPerM2.toFixed(2)} t/m²
                </span>
              </div>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="text-[11px] font-semibold text-muted-foreground">Capacidade Admissível do Solo</span>
                <span className="font-data text-muted-foreground font-mono font-bold">{soil.capacityTonsPerM2.toFixed(1)} t/m²</span>
              </div>
            </div>

            <div className="p-4 bg-muted/20 border border-border rounded-xl space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground font-medium">Fator de Carga no Solo:</span>
                <span
                  className={cn(
                    "font-data font-bold",
                    calculations.status === "OK" && "text-emerald-600 dark:text-emerald-400",
                    calculations.status === "ATTENTION" && "text-amber-600 dark:text-amber-400",
                    calculations.status === "CRITICAL" && "text-red-600 dark:text-red-400"
                  )}
                >
                  {formatPercent(calculations.utilizationRate)}
                </span>
              </div>
              <div className="w-full bg-muted h-2.5 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-300 rounded-full",
                    calculations.status === "OK" && "bg-emerald-500",
                    calculations.status === "ATTENTION" && "bg-amber-500",
                    calculations.status === "CRITICAL" && "bg-red-500"
                  )}
                  style={{ width: `${Math.min(100, calculations.utilizationRate)}%` }}
                />
              </div>

              <div className="pt-1.5 text-xs flex items-start gap-2">
                {calculations.status === "OK" && (
                  <>
                    <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-foreground/80">
                      Pressão dentro dos limites admissíveis. O solo suporta o patolamento com segurança.
                    </span>
                  </>
                )}
                {calculations.status === "ATTENTION" && (
                  <>
                    <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span className="text-amber-700 dark:text-amber-300">
                      Pressão próxima ao limite ({formatPercent(calculations.utilizationRate)}). Monitore recalque diferencial dos dormentes.
                    </span>
                  </>
                )}
                {calculations.status === "CRITICAL" && (
                  <>
                    <AlertOctagon className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <span className="text-red-700 dark:text-red-300 font-semibold">
                      ATENÇÃO: Risco de afundamento de patola! Aumente a área dos dormentes para no mínimo{" "}
                      {MAT_OPTIONS[3].sideM}x{MAT_OPTIONS[3].sideM}m ou compacte a base.
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="text-[11px] text-muted-foreground flex justify-between px-1 font-mono">
              <span>Tara: {formatKg(customCraneWeightKg)}</span>
              <span>Carga: {formatKg(grossLoadKg)}</span>
              <span className="text-foreground font-bold">Total: {formatKg(customCraneWeightKg + grossLoadKg)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
