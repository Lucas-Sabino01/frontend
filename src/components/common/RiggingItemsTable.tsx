import { Plus, Target, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { formatKg } from "@/lib/format"
import { calculateSlingTension } from "@/lib/calculation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { LiftingDevice, RiggingItem } from "@/types/liftcore"
import { cn } from "@/lib/utils"

export interface SelectedRigging {
  itemId: number
  quantity: number
  angleDeg?: number
  legsCount?: number
}

export interface SelectedDevice {
  deviceId: number
  quantity: number
}

interface RiggingItemsTableProps {
  selectedRigging: SelectedRigging[]
  onRiggingChange: (items: SelectedRigging[]) => void
  selectedDevices: SelectedDevice[]
  onDevicesChange: (devices: SelectedDevice[]) => void
  riggingCatalog: RiggingItem[]
  deviceCatalog: LiftingDevice[]
  grossLoadKg?: number
  readOnly?: boolean
}

export function RiggingItemsTable({
  selectedRigging,
  onRiggingChange,
  selectedDevices,
  onDevicesChange,
  riggingCatalog,
  deviceCatalog,
  grossLoadKg = 3450,
  readOnly = false,
}: RiggingItemsTableProps) {
  const totalRiggingKg = selectedRigging.reduce((acc, sr) => {
    const item = riggingCatalog.find((r) => r.id === sr.itemId)
    return acc + (item?.unitWeightKg || 0) * sr.quantity
  }, 0)

  const totalDevicesKg = selectedDevices.reduce((acc, sd) => {
    const dev = deviceCatalog.find((d) => d.id === sd.deviceId)
    return acc + (dev?.unitWeightKg || 0) * sd.quantity
  }, 0)

  const grandTotalSlingKg = totalRiggingKg + totalDevicesKg

  const handleAutoSizeRigging = () => {
    if (riggingCatalog.length === 0 && deviceCatalog.length === 0) {
      toast.warning("Catálogo de lingadas vazio para dimensionamento.")
      return
    }

    const targetLoadKg = Math.max(3450, grossLoadKg || 0)

    const slingCandidates = riggingCatalog.filter(
      (r) => !r.description.toLowerCase().includes("manilha")
    )
    const slingPool = (slingCandidates.length > 0 ? slingCandidates : riggingCatalog)
      .slice()
      .sort((a, b) => (a.capacityKg || 0) - (b.capacityKg || 0))

    const bestSling =
      slingPool.find(
        (r) => calculateSlingTension(targetLoadKg, 30, 4, r.capacityKg || 5000).utilizationRate <= 80
      ) || slingPool[slingPool.length - 1]

    const shacklePool = riggingCatalog
      .filter((r) => r.description.toLowerCase().includes("manilha"))
      .slice()
      .sort((a, b) => (a.capacityKg || 0) - (b.capacityKg || 0))

    const bestShackle =
      shacklePool.find(
        (r) => calculateSlingTension(targetLoadKg, 0, 4, r.capacityKg || 5000).utilizationRate <= 80
      ) ||
      shacklePool[shacklePool.length - 1] ||
      riggingCatalog.find((r) => bestSling && r.id !== bestSling.id)

    const nextRigging: SelectedRigging[] = []
    if (bestSling) {
      nextRigging.push({
        itemId: bestSling.id,
        quantity: 4,
        angleDeg: 30,
        legsCount: 4,
      })
    }
    if (bestShackle && (!bestSling || bestShackle.id !== bestSling.id)) {
      nextRigging.push({
        itemId: bestShackle.id,
        quantity: 4,
        angleDeg: 0,
        legsCount: 4,
      })
    }
    if (nextRigging.length > 0) {
      onRiggingChange(nextRigging)
    }

    const sortedDevices = deviceCatalog
      .slice()
      .sort((a, b) => (a.capacityKg || 0) - (b.capacityKg || 0))
    const bestDevice =
      sortedDevices.find((d) => (targetLoadKg / (d.capacityKg || 15000)) * 100 <= 85) ||
      sortedDevices[sortedDevices.length - 1]

    if (bestDevice) {
      onDevicesChange([{ deviceId: bestDevice.id, quantity: 1 }])
    }

    const slingTension = bestSling
      ? calculateSlingTension(targetLoadKg, 30, 4, bestSling.capacityKg || 5000)
      : null

    toast.success(
      bestSling
        ? `Lingada NBR 15637 dimensionada: 4× ${bestSling.description} (${slingTension?.utilizationRate.toFixed(1)}% CMT)${bestDevice ? ` + ${bestDevice.description}` : ""}`
        : `Dispositivo ${bestDevice?.description} dimensionado para ${formatKg(targetLoadKg)}`
    )
  }

  return (
    <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border bg-muted/60 px-5 py-3.5 gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="font-heading font-bold text-foreground uppercase tracking-wide text-xs">
            Composição da Lingada, Tensões Angulares e Acessórios BOM
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span className="text-[11px] text-muted-foreground font-mono">NBR 15637 / ASME B30.9 (Limite Máx. 85%)</span>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAutoSizeRigging}
              className="h-8 text-xs font-mono rounded-xl bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer shadow-2xs"
              title="Calcula tração em 4 pernas a 30° e monta cintas, manilhas e balancim ideais (NBR 15637)"
            >
              <Target className="size-3.5 mr-1.5" />
              Dimensionar Lingada Ideal
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (riggingCatalog.length > 0) {
                  onRiggingChange([
                    ...selectedRigging,
                    { itemId: riggingCatalog[0].id, quantity: 2, angleDeg: 28, legsCount: 2 },
                  ])
                }
              }}
              className="h-8 text-xs rounded-xl bg-card border-border text-foreground hover:bg-muted hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer shadow-2xs"
            >
              <Plus className="size-3.5 mr-1 text-amber-500" />
              + Acessório (Cinta/Manilha)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (deviceCatalog.length > 0) {
                  onDevicesChange([...selectedDevices, { deviceId: deviceCatalog[0].id, quantity: 1 }])
                }
              }}
              className="h-8 text-xs rounded-xl bg-card border-border text-foreground hover:bg-muted hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer shadow-2xs"
            >
              <Plus className="size-3.5 mr-1 text-sky-500" />
              + Balancim CAD
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-[10px] uppercase text-muted-foreground font-semibold">
              <th className="py-2.5 px-2.5 w-8 text-center font-normal">Pos.</th>
              <th className="py-2.5 px-2.5 w-20 font-normal">Tipo</th>
              <th className="py-2.5 px-2.5 font-normal">Especificação Técnica</th>
              <th className="py-2.5 px-2 w-14 text-center font-normal" title="Quantidade de peças">Qtd</th>
              <th className="py-2.5 px-2 w-14 text-center font-normal" title="Número de pernas dividindo a tração">Pernas (n)</th>
              <th className="py-2.5 px-2 w-16 text-center font-normal" title="Ângulo de inclinação com a vertical (0° a 60°)">Ângulo (α)</th>
              <th className="py-2.5 px-2 w-16 text-right font-normal" title="Fator angular: 1/cos(α)">Fator</th>
              <th className="py-2.5 px-2 w-24 text-right font-normal" title="Tensão efetiva atuante por perna">Tensão Te</th>
              <th className="py-2.5 px-2 w-22 text-right font-normal" title="Capacidade máxima de trabalho (CMT)">Capac. CMT</th>
              <th className="py-2.5 px-3 w-36 text-center font-normal" title="Taxa de utilização individual (Máximo 85% por norma)">Utilização (%)</th>
              <th className="py-2.5 px-2.5 w-20 text-right font-normal">Total (kg)</th>
              {!readOnly && <th className="py-2.5 px-2 w-8 text-center font-normal"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-foreground text-xs">
            {selectedRigging.map((sr, idx) => {
              const item = riggingCatalog.find((r) => r.id === sr.itemId)
              const rowWeight = (item?.unitWeightKg || 0) * sr.quantity

              const defaultAngle = item?.description.toLowerCase().includes("3m")
                ? 28
                : item?.description.toLowerCase().includes("4m")
                ? 41
                : item?.description.toLowerCase().includes("manilha")
                ? 0
                : 30

              const angle = sr.angleDeg !== undefined ? sr.angleDeg : defaultAngle
              const legs = sr.legsCount !== undefined ? sr.legsCount : 2
              const tension = calculateSlingTension(
                grossLoadKg,
                angle,
                legs,
                item?.capacityKg || 5000
              )

              return (
                <tr key={`rig-${idx}`} className="hover:bg-muted/50 transition-colors">
                  <td className="py-2 px-2.5 text-center text-muted-foreground font-mono text-[10px]">
                    {String(idx + 1).padStart(2, "0")}
                  </td>
                  <td className="py-2 px-2.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/40 font-semibold text-[10px]">
                      ACESSÓRIO
                    </span>
                  </td>
                  <td className="py-2 px-2.5">
                    {readOnly ? (
                      <span className="text-foreground font-medium">
                        {item?.description}{item?.type ? ` (${item.type})` : ""}
                      </span>
                    ) : (
                      <Select
                        value={sr.itemId ? String(sr.itemId) : ""}
                        onValueChange={(val) => {
                          if (val) {
                            const num = Number(val)
                            onRiggingChange(
                              selectedRigging.map((r, i) => (i === idx ? { ...r, itemId: num } : r))
                            )
                          }
                        }}
                        items={riggingCatalog.map((r) => ({
                          value: String(r.id),
                          label: `${r.description}${r.type ? ` (${r.type})` : ""}`,
                        }))}
                      >
                        <SelectTrigger className="h-8 text-xs bg-background border-input text-foreground rounded-lg">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent className="w-[420px] max-w-[90vw]">
                          <SelectGroup>
                            {riggingCatalog.map((r) => (
                              <SelectItem key={r.id} value={String(r.id)}>
                                {r.description}{r.type ? ` (${r.type})` : ""} · Cap. {formatKg(r.capacityKg)}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="py-2 px-2 text-center">
                    {readOnly ? (
                      <span className="font-data font-semibold text-foreground">{sr.quantity}</span>
                    ) : (
                      <Input
                        type="number"
                        min="1"
                        value={sr.quantity}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value))
                          onRiggingChange(
                            selectedRigging.map((r, i) => (i === idx ? { ...r, quantity: val } : r))
                          )
                        }}
                        className="h-8 w-13 text-center text-xs bg-background border-input font-data mx-auto rounded-lg"
                      />
                    )}
                  </td>
                  <td className="py-2 px-2 text-center">
                    {readOnly ? (
                      <span className="font-data text-foreground">{legs}</span>
                    ) : (
                      <Input
                        type="number"
                        min="1"
                        max="8"
                        value={legs}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value))
                          onRiggingChange(
                            selectedRigging.map((r, i) => (i === idx ? { ...r, legsCount: val } : r))
                          )
                        }}
                        className="h-8 w-13 text-center text-xs bg-background border-input font-data mx-auto rounded-lg"
                      />
                    )}
                  </td>
                  <td className="py-2 px-2 text-center">
                    {readOnly ? (
                      <span className="font-data font-semibold text-sky-700 dark:text-sky-400">{angle}°</span>
                    ) : (
                      <div className="flex items-center justify-center gap-0.5">
                        <Input
                          type="number"
                          min="0"
                          max="65"
                          value={angle}
                          onChange={(e) => {
                            const val = Math.min(65, Math.max(0, Number(e.target.value)))
                            onRiggingChange(
                              selectedRigging.map((r, i) => (i === idx ? { ...r, angleDeg: val } : r))
                            )
                          }}
                          className="h-8 w-14 text-center text-xs bg-background border-input font-data font-semibold text-sky-700 dark:text-sky-400 rounded-lg"
                        />
                        <span className="text-[10px] text-muted-foreground font-bold">°</span>
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-data text-muted-foreground text-[11px]">
                    {tension.angleFactor.toFixed(2)}x
                  </td>
                  <td className="py-2 px-2 text-right font-data font-bold text-foreground text-[11px]">
                    {formatKg(tension.effectiveTensionKg)}
                  </td>
                  <td className="py-2 px-2 text-right font-data text-muted-foreground text-[11px]">
                    {formatKg(item?.capacityKg || 0)}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1.5 justify-center">
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden border border-border">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            tension.safetyStatus === "CRITICAL"
                              ? "bg-red-500"
                              : tension.safetyStatus === "ATTENTION"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          )}
                          style={{ width: `${Math.min(100, tension.utilizationRate)}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          "font-data font-bold text-[10px] min-w-[38px] text-right",
                          tension.safetyStatus === "CRITICAL"
                            ? "text-red-700 dark:text-red-400"
                            : tension.safetyStatus === "ATTENTION"
                            ? "text-amber-700 dark:text-amber-400"
                            : "text-emerald-700 dark:text-emerald-400"
                        )}
                      >
                        {tension.utilizationRate.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-2.5 text-right font-data font-bold text-foreground">
                    {formatKg(rowWeight)}
                  </td>
                  {!readOnly && (
                    <td className="py-2 px-2 text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onRiggingChange(selectedRigging.filter((_, i) => i !== idx))}
                        className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400 h-6 w-6 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              )
            })}

            {selectedDevices.map((sd, idx) => {
              const dev = deviceCatalog.find((d) => d.id === sd.deviceId)
              const rowWeight = (dev?.unitWeightKg || 0) * sd.quantity
              const posNum = selectedRigging.length + idx + 1
              return (
                <tr key={`dev-${idx}`} className="hover:bg-muted/50 transition-colors">
                  <td className="py-2 px-2.5 text-center text-muted-foreground font-mono text-[10px]">
                    {String(posNum).padStart(2, "0")}
                  </td>
                  <td className="py-2 px-2.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-900 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-500/40 font-semibold text-[10px]">
                      BALANCIM
                    </span>
                  </td>
                  <td className="py-2 px-2.5">
                    {readOnly ? (
                      <span className="text-foreground font-medium">
                        {dev?.description}{" "}
                        {dev?.drawingReference && (
                          <span className="text-sky-700 dark:text-sky-400 text-[10px]">({dev.drawingReference})</span>
                        )}
                      </span>
                    ) : (
                      <Select
                        value={sd.deviceId ? String(sd.deviceId) : ""}
                        onValueChange={(val) => {
                          if (val) {
                            const num = Number(val)
                            onDevicesChange(
                              selectedDevices.map((d, i) => (i === idx ? { ...d, deviceId: num } : d))
                            )
                          }
                        }}
                        items={deviceCatalog.map((d) => ({
                          value: String(d.id),
                          label: d.description,
                        }))}
                      >
                        <SelectTrigger className="h-8 text-xs bg-background border-input text-foreground rounded-lg">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent className="w-[420px] max-w-[90vw]">
                          <SelectGroup>
                            {deviceCatalog.map((d) => (
                              <SelectItem key={d.id} value={String(d.id)}>
                                {d.description} · {formatKg(d.unitWeightKg)}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="py-2 px-2 text-center">
                    {readOnly ? (
                      <span className="font-data font-semibold text-foreground">{sd.quantity}</span>
                    ) : (
                      <Input
                        type="number"
                        min="1"
                        value={sd.quantity}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value))
                          onDevicesChange(
                            selectedDevices.map((d, i) => (i === idx ? { ...d, quantity: val } : d))
                          )
                        }}
                        className="h-8 w-13 text-center text-xs bg-background border-input font-data mx-auto rounded-lg"
                      />
                    )}
                  </td>
                  <td colSpan={6} className="py-2 px-3 text-muted-foreground italic text-[11px]">
                    Dispositivo rígido de içamento modular · Ref: {dev?.drawingReference || "SW-BAL-5000"}
                  </td>
                  <td className="py-2 px-2.5 text-right font-data font-bold text-foreground">
                    {formatKg(rowWeight)}
                  </td>
                  {!readOnly && (
                    <td className="py-2 px-2 text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onDevicesChange(selectedDevices.filter((_, i) => i !== idx))}
                        className="text-muted-foreground hover:text-red-600 dark:hover:text-red-400 h-6 w-6 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              )
            })}

            {selectedRigging.length === 0 && selectedDevices.length === 0 && (
              <tr>
                <td colSpan={readOnly ? 11 : 12} className="py-8 text-center text-muted-foreground italic">
                  Nenhum acessório ou dispositivo vinculado à lingada. Clique em &quot;+ Acessório&quot; para iniciar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-muted/60 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-4 text-muted-foreground text-xs flex-wrap">
          <span>Acessórios: <strong className="text-foreground font-data font-bold">{formatKg(totalRiggingKg)}</strong></span>
          <span className="text-muted-foreground/40">·</span>
          <span>Balancins: <strong className="text-foreground font-data font-bold">{formatKg(totalDevicesKg)}</strong></span>
          <span className="text-muted-foreground/40">·</span>
          <span>
            Fórmula de Tensão: <code className="text-amber-600 dark:text-amber-400 font-mono font-bold">Te = (P / n) · (1 / cos α)</code>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="uppercase text-[11px] font-mono tracking-wider text-muted-foreground font-bold">
            (=) PESO TOTAL DA LINGADA:
          </span>
          <span className="font-data font-black text-base text-amber-600 dark:text-amber-400">
            {formatKg(grandTotalSlingKg)}
          </span>
        </div>
      </div>
    </div>
  )
}
