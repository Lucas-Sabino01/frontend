import { AlertOctagon, AlertTriangle, CheckCircle2, Wind } from "lucide-react"
import { formatPercent } from "@/lib/format"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export interface WindTelemetryCardProps {
  windSpeedMs: number
  onWindSpeedChange: (speedMs: number) => void
  loadLengthM: number
  loadHeightM: number
  boomLengthM: number
  className?: string
  readOnly?: boolean
}

export function WindTelemetryCard({
  windSpeedMs,
  onWindSpeedChange,
  loadLengthM,
  loadHeightM,
  boomLengthM,
  className,
  readOnly = false,
}: WindTelemetryCardProps) {
  const MAX_PERMISSIBLE_WIND_MS = 9.0
  const CRITICAL_WIND_MS = 12.0

  const windSpeedKmh = windSpeedMs * 3.6

  const windAreaM2 = Math.max(0.5, loadLengthM * loadHeightM)

  const airDensity = 1.225
  const dragCoeff = 1.2
  const dynamicPressureNPerM2 = 0.5 * airDensity * Math.pow(windSpeedMs, 2)
  const dragForceN = dynamicPressureNPerM2 * dragCoeff * windAreaM2
  const dragForceKgf = dragForceN / 9.80665

  const windUtilization = (windSpeedMs / MAX_PERMISSIBLE_WIND_MS) * 100

  let status: "OK" | "ATTENTION" | "CRITICAL" = "OK"
  if (windSpeedMs > MAX_PERMISSIBLE_WIND_MS) {
    status = "CRITICAL"
  } else if (windSpeedMs > 6.5) {
    status = "ATTENTION"
  }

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
              status === "CRITICAL"
                ? "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
                : status === "ATTENTION"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                : "bg-sky-500/10 border-sky-500/30 text-sky-600 dark:text-sky-400"
            )}
          >
            <Wind className={cn("size-4", status === "CRITICAL" && "animate-pulse")} />
          </div>
          <span className="font-heading font-bold text-foreground uppercase tracking-wide text-xs">
            Anemômetro & Condições Climáticas (ASME B30.5)
          </span>
        </div>
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border uppercase",
            status === "OK" && "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-500/40 dark:text-emerald-400",
            status === "ATTENTION" && "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:border-amber-500/40 dark:text-amber-400",
            status === "CRITICAL" && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:border-red-500/50 dark:text-red-400 animate-pulse"
          )}
        >
          {status === "OK" && "Vento Favorável"}
          {status === "ATTENTION" && "Alerta de Rajadas"}
          {status === "CRITICAL" && "Interdição de Içamento"}
        </span>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <Label className="text-[11px] font-semibold text-foreground">
              Velocidade do Vento Medida no Canteiro
            </Label>
            <div className="flex items-center gap-2 mt-1.5">
              <Input
                type="number"
                step="0.5"
                min="0"
                max="25"
                value={windSpeedMs}
                onChange={(e) => onWindSpeedChange(Math.max(0, Number(e.target.value) || 0))}
                disabled={readOnly}
                className="bg-background border-input text-xs font-data font-bold text-foreground h-9 w-24 rounded-xl text-center focus:border-primary"
              />
              <span className="text-muted-foreground text-xs font-mono font-bold">m/s</span>
              <span className="text-muted-foreground text-xs font-mono font-bold">
                ({windSpeedKmh.toFixed(1)} km/h)
              </span>
            </div>
          </div>

          <div className="space-y-1.5 bg-muted/20 p-3 rounded-xl border border-border">
            <div className="flex justify-between text-[10px] text-muted-foreground font-mono font-semibold">
              <span>0 m/s</span>
              <span className="text-amber-600 dark:text-amber-400">Limite Seguro: {MAX_PERMISSIBLE_WIND_MS} m/s</span>
              <span className="text-red-600 dark:text-red-400">Interdição: {CRITICAL_WIND_MS} m/s</span>
            </div>
            <input
              type="range"
              min="0"
              max="16"
              step="0.5"
              value={windSpeedMs}
              onChange={(e) => onWindSpeedChange(Number(e.target.value))}
              disabled={readOnly}
              className="w-full accent-primary cursor-pointer h-2 bg-muted rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-background p-3 rounded-xl border border-border">
            <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block font-semibold">
              Área Vélica (A)
            </span>
            <span className="font-data font-bold text-foreground text-sm mt-0.5 block">
              {windAreaM2.toFixed(2)} m²
            </span>
          </div>

          <div className="bg-background p-3 rounded-xl border border-border">
            <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block font-semibold">
              Arrasto Lateral (Fw)
            </span>
            <span
              className={cn(
                "font-data font-bold text-sm mt-0.5 block",
                dragForceKgf > 300 ? "text-amber-600 dark:text-amber-400" : "text-foreground"
              )}
            >
              {dragForceKgf.toFixed(1)} kgf
            </span>
          </div>

          <div className="bg-background p-3 rounded-xl border border-border">
            <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block font-semibold">
              Uso Limite Vento
            </span>
            <span
              className={cn(
                "font-data font-bold text-sm mt-0.5 block",
                status === "OK" ? "text-emerald-600 dark:text-emerald-400" : status === "ATTENTION" ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400"
              )}
            >
              {formatPercent(windUtilization)}
            </span>
          </div>
        </div>

        <div className="text-xs flex items-start gap-2.5 p-3 rounded-xl border border-border bg-muted/20">
          {status === "OK" && (
            <>
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="text-foreground/80">
                Condições climáticas favoráveis para içamento. A lança de {boomLengthM.toFixed(1)}m opera dentro da estabilidade aerodinâmica recomendada pelo fabricante.
              </span>
            </>
          )}
          {status === "ATTENTION" && (
            <>
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="text-amber-700 dark:text-amber-300">
                Atenção: Vento moderado ({windSpeedKmh.toFixed(1)} km/h). Obrigatório uso de cabos-guia (taglines) duplos para controle de giro da carga.
              </span>
            </>
          )}
          {status === "CRITICAL" && (
            <>
              <AlertOctagon className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <span className="text-red-700 dark:text-red-300 font-semibold">
                OPERAÇÃO INTERDITADA: Velocidade de {windSpeedKmh.toFixed(1)} km/h excede o limite ASME B30.5 (32 km/h). Proibido içamento até redução das rajadas.
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
