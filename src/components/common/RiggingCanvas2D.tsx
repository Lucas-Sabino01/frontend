import * as React from "react"
import {
  AlertTriangle,
  Crosshair,
  Download,
  Eye,
  Focus,
  Grid,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react"
import { formatKg, formatPercent } from "@/lib/format"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export type CADViewMode = "elevation" | "top_isolation" | "rigging_detail"

export interface CADOutriggerSummary {
  rDE: number
  rDD: number
  rTE: number
  rTD: number
  maxReactionT: number
  criticalPadCode: "P1" | "P2" | "P3" | "P4"
  status: "OK" | "ATTENTION" | "CRITICAL"
}

export interface CADRiggingSummary {
  topLabel: string
  topSub: string
  beamLabel: string
  bottomLabel: string
  bottomSub: string
  maxUtilPct: number
  approved: boolean
}

export interface CADObstacleConfig {
  enabled: boolean
  distanceM: number
  heightM: number
}

interface RiggingCanvas2DProps {
  radiusM: number
  boomLengthM: number
  loadWidthM: number
  loadHeightM: number
  loadWeightKg: number
  grossWeightKg: number
  capacityAtRadiusKg: number
  utilizationRate: number
  safetyStatus: "OK" | "ATTENTION" | "CRITICAL"
  craneModel?: string
  truckModel?: string
  loadDescription?: string
  outriggerReactions?: CADOutriggerSummary
  riggingSummary?: CADRiggingSummary
  obstacle?: CADObstacleConfig
  cgOffsetPct?: number
  className?: string
  initialViewMode?: CADViewMode
  onOpenExplanation?: (topic?: string) => void
}

export function RiggingCanvas2D({
  radiusM,
  boomLengthM,
  loadWidthM,
  loadHeightM,
  loadWeightKg,
  grossWeightKg,
  capacityAtRadiusKg,
  utilizationRate,
  safetyStatus,
  craneModel = "Guindaste All-Terrain",
  loadDescription = "Carga Suspensa",
  outriggerReactions,
  riggingSummary,
  obstacle,
  cgOffsetPct = 50,
  className,
  initialViewMode = "elevation",
  onOpenExplanation,
}: RiggingCanvas2DProps) {
  const [viewMode, setViewMode] = React.useState<CADViewMode>(initialViewMode)

  const [showGrid, setShowGrid] = React.useState(true)
  const [showDimensions, setShowDimensions] = React.useState(true)
  const [showCG, setShowCG] = React.useState(true)

  const [zoom, setZoom] = React.useState(1.0)
  const [pan, setPan] = React.useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = React.useState(false)
  const [isFocused, setIsFocused] = React.useState(false)
  const [isFullscreen, setIsFullscreen] = React.useState(false)

  React.useEffect(() => {
    if (!isFullscreen) return
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false)
    }
    window.addEventListener("keydown", onEsc)
    return () => window.removeEventListener("keydown", onEsc)
  }, [isFullscreen])
  const dragStartRef = React.useRef({ x: 0, y: 0, panX: 0, panY: 0 })
  const containerRef = React.useRef<HTMLDivElement>(null)
  const svgRef = React.useRef<SVGSVGElement>(null)

  const [isDark, setIsDark] = React.useState<boolean>(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false
  )

  React.useEffect(() => {
    const root = document.documentElement
    const syncTheme = () => setIsDark(root.classList.contains("dark"))
    syncTheme()
    const observer = new MutationObserver(syncTheme)
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  const palette = isDark
    ? {
        sheetBg: "#09090b",
        titleText: "#f8fafc",
        subText: "#cbd5e1",
        mutedText: "#94a3b8",
        groundStroke: "#71717a",
        hatchStroke: "#52525b",
        steelCable: "#e2e8f0",
        pistonRod: "#e2e8f0",
        amberDim: "#fbbf24",
        amberStroke: "#f59e0b",
        skyDim: "#38bdf8",
        purpleDim: "#c084fc",
        greenDim: "#4ade80",
        axisDash: "#27272a",
        calloutBg: "#18181b",
        calloutBorder: "#3f3f46",
      }
    : {
        sheetBg: "#f8fafc",
        titleText: "#0f172a",
        subText: "#334155",
        mutedText: "#475569",
        groundStroke: "#475569",
        hatchStroke: "#94a3b8",
        steelCable: "#334155",
        pistonRod: "#64748b",
        amberDim: "#b45309",
        amberStroke: "#d97706",
        skyDim: "#0369a1",
        purpleDim: "#7e22ce",
        greenDim: "#15803d",
        axisDash: "#cbd5e1",
        calloutBg: "#ffffff",
        calloutBorder: "#94a3b8",
      }

  const SVG_W = 1040
  const SVG_H = 640
  const Y_GROUND = 460
  const X_PIVOT = 260
  const Y_PIVOT = 390

  const validRadiusM = Math.max(radiusM, 1)
  const validBoomM = Math.max(boomLengthM, validRadiusM * 1.05)

  const cosTheta = Math.min(1, Math.max(0.08, validRadiusM / validBoomM))
  const thetaRad = Math.acos(cosTheta)
  const thetaDeg = (thetaRad * 180) / Math.PI
  const sinTheta = Math.sin(thetaRad)

  const tipHeightM = validBoomM * sinTheta

  const spanXM = Math.max(validRadiusM + Math.max(loadWidthM / 2, 1.5) + 5.5, 21)
  const spanYM = Math.max(tipHeightM + 5.5, 14)

  const availableW_px = SVG_W - X_PIVOT - 125
  const availableH_px = Y_GROUND - 115

  const scaleX = availableW_px / spanXM
  const scaleY = availableH_px / spanYM
  const scale = Math.min(scaleX, scaleY, 22)

  const X_TIP = X_PIVOT + validRadiusM * scale
  const Y_TIP = Y_PIVOT - tipHeightM * scale

  const X_LOAD = X_TIP
  const loadW_px = Math.max(52, Math.min(loadWidthM * scale, 165))
  const loadH_px = Math.max(38, Math.min(loadHeightM * scale, 112))
  const Y_LOAD_BOTTOM = Y_GROUND - 26
  const Y_LOAD_TOP = Y_LOAD_BOTTOM - loadH_px

  const slingH_px = Math.max(38, loadW_px * 0.55)
  const Y_HOOK = Y_LOAD_TOP - slingH_px

  const liveOutriggers: CADOutriggerSummary = outriggerReactions ?? {
    rDE: 2.1,
    rDD: 16.4,
    rTE: 2.1,
    rTD: 20.8,
    maxReactionT: 20.8,
    criticalPadCode: "P4",
    status: "OK",
  }

  const liveRigging: CADRiggingSummary = riggingSummary ?? {
    topLabel: "2x CINTAS SUP. TUBULARES 4m",
    topSub: "CMT 5,0t · Fator 1,33× · Te = 2,50t",
    beamLabel: "BALANCIM MODULAR 5,00 m · CMT 15.000 kg",
    bottomLabel: "4x CINTAS INF. TUBULARES 3m",
    bottomSub: "CMT 5,0t · Fator 1,13× · Te = 1,95t",
    maxUtilPct: 60.0,
    approved: true,
  }

  const obsCalc = React.useMemo(() => {
    if (!obstacle?.enabled || obstacle.distanceM <= 0 || obstacle.heightM <= 0) return null
    const distM = obstacle.distanceM
    const hObsM = obstacle.heightM
    const xObs = X_PIVOT + distM * scale
    const wObsPx = Math.max(16, Math.min(28, 0.85 * scale))
    const hObsPx = Math.min(Y_GROUND - 80, hObsM * scale)
    const yObsTop = Y_GROUND - hObsPx

    const yBoomCenterAtObs =
      distM <= validRadiusM
        ? Y_PIVOT - distM * Math.tan(thetaRad) * scale
        : Y_TIP
    const yBoomBottomAtObs = yBoomCenterAtObs + 11

    const hitsLoadZone = Math.abs(xObs - X_LOAD) < (loadW_px / 2 + wObsPx / 2 + 4) && yObsTop < Y_LOAD_BOTTOM + 8
    const verticalGapPx = yObsTop - (hitsLoadZone ? Y_LOAD_BOTTOM : yBoomBottomAtObs)
    const clearanceM = verticalGapPx / scale
    const isCollision =
      hitsLoadZone || distM > validRadiusM + 0.1
        ? (hitsLoadZone && yObsTop <= Y_GROUND) || clearanceM < 0.5
        : clearanceM < 0.5

    return {
      distM,
      hObsM,
      xObs,
      wObsPx,
      hObsPx,
      yObsTop,
      yBoomBottomAtObs,
      clearanceM,
      isCollision,
      hitsLoadZone,
    }
  }, [obstacle, scale, validRadiusM, thetaRad, Y_TIP, X_LOAD, loadW_px, Y_LOAD_BOTTOM])

  const statusColor =
    safetyStatus === "CRITICAL"
      ? "#ef4444"
      : safetyStatus === "ATTENTION"
      ? "#f59e0b"
      : "#10b981"

  const currentW = SVG_W / zoom
  const currentH = SVG_H / zoom
  const currentX = (SVG_W - currentW) / 2 - pan.x
  const currentY = (SVG_H - currentH) / 2 - pan.y

  const handleMouseDown = (e: React.MouseEvent) => {
    containerRef.current?.focus()
    setIsFocused(true)
    if (e.button !== 0 && e.button !== 1) return
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const dx = ((e.clientX - dragStartRef.current.x) / rect.width) * (SVG_W / zoom)
    const dy = ((e.clientY - dragStartRef.current.y) / rect.height) * (SVG_H / zoom)
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    })
  }

  const handleMouseUp = () => setIsDragging(false)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (isFullscreen) {
        setIsFullscreen(false)
      }
      containerRef.current?.blur()
      setIsFocused(false)
    } else if (e.key === "+" || e.key === "=") {
      setZoom((z) => Math.min(3.0, Number((z + 0.25).toFixed(2))))
    } else if (e.key === "-") {
      setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
    } else if (e.key === "0") {
      setZoom(1.0)
      setPan({ x: 0, y: 0 })
    }
  }

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleNativeWheel = (e: WheelEvent) => {
      const hasFocus =
        document.activeElement === container || container.contains(document.activeElement)
      const hasCtrl = e.ctrlKey || e.metaKey

      if (hasFocus || hasCtrl) {
        e.preventDefault()
        e.stopPropagation()
        const delta = e.deltaY < 0 ? 0.15 : -0.15
        setZoom((prev) => Math.min(3.0, Math.max(0.75, Number((prev + delta).toFixed(2)))))
      }
    }

    container.addEventListener("wheel", handleNativeWheel, { passive: false })
    return () => {
      container.removeEventListener("wheel", handleNativeWheel)
    }
  }, [])

  const handleZoomIn = () => setZoom((z) => Math.min(3.0, Number((z + 0.25).toFixed(2))))
  const handleZoomOut = () => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
  const handleReset = () => {
    setZoom(1.0)
    setPan({ x: 0, y: 0 })
    toast.info("Visualização 1:1 redefinida.")
  }

  const exportSVG = () => {
    if (!svgRef.current) return
    try {
      const svgData = new XMLSerializer().serializeToString(svgRef.current)
      const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `croqui-rigging-${viewMode}-R${validRadiusM.toFixed(1)}m.svg`
      link.click()
      URL.revokeObjectURL(url)
      toast.success("Croqui vetorial SVG exportado com sucesso.")
    } catch {
      toast.error("Erro ao exportar SVG.")
    }
  }

  const exportPNG = () => {
    if (!svgRef.current) return
    try {
      const svgData = new XMLSerializer().serializeToString(svgRef.current)
      const img = new Image()
      const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(svgBlob)
      img.onload = () => {
        const canvas = document.createElement("canvas")
        canvas.width = SVG_W * 2
        canvas.height = SVG_H * 2
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.fillStyle = palette.sheetBg
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const pngUrl = canvas.toDataURL("image/png")
          const link = document.createElement("a")
          link.href = pngUrl
          link.download = `croqui-rigging-${viewMode}-R${validRadiusM.toFixed(1)}m.png`
          link.click()
          toast.success("Croqui em alta resolução PNG (2x) exportado com sucesso.")
        }
        URL.revokeObjectURL(url)
      }
      img.src = url
    } catch {
      toast.error("Erro ao exportar imagem PNG.")
    }
  }

  const TOP_CX = 320
  const TOP_CY = 340
  const topScale = 21
  const isolationRadiusM = validRadiusM + 2.0
  const isolationRadiusPx = isolationRadiusM * topScale
  const operationRadiusPx = validRadiusM * topScale
  const loadTopX = TOP_CX + operationRadiusPx
  const loadTopY = TOP_CY

  return (
    <div
      className={cn(
        isFullscreen
          ? "fixed inset-3 z-50 border-2 border-primary/50 bg-card rounded-2xl shadow-2xl flex flex-col overflow-hidden select-none"
          : "relative flex flex-col border border-border bg-card rounded-2xl overflow-hidden select-none shadow-xs",
        !isFullscreen && className
      )}
    >
      <div className="flex flex-wrap items-center justify-between border-b border-border bg-muted/40 px-5 py-3.5 text-xs font-mono gap-3.5">
        <div className="flex flex-wrap items-center bg-background border border-border rounded-xl p-1.5 gap-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("elevation")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-2 cursor-pointer",
              viewMode === "elevation"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            title="Vista de Elevação Lateral (Geometria da Lança, Moitão e Solo)"
          >
            <span>📐 Elevação Lateral</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("top_isolation")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-2 cursor-pointer",
              viewMode === "top_isolation"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            title="Planta Baixa com Patolas e Raio de Isolamento NR-18 (+2m)"
          >
            <span>🌐 Planta Baixa (NR-18)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("rigging_detail")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-2 cursor-pointer",
              viewMode === "rigging_detail"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            title="Detalhe Estrutural da Lingada (Balancim, Manilhas e Cintas em Ângulo)"
          >
            <span>🪢 Detalhe da Lingada</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-background border border-border rounded-xl p-1 gap-0.5 shadow-xs">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              title="Reduzir Zoom (-)"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="px-2 text-[11px] font-data text-foreground font-semibold min-w-[44px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              title="Aumentar Zoom (+)"
            >
              <Plus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2 py-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors text-[11px] border-l border-border ml-0.5 flex items-center gap-1"
              title="Redefinir visualização (1:1)"
            >
              <RotateCcw className="size-3" />
              <span>1:1</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isFocused) {
                containerRef.current?.blur()
                setIsFocused(false)
              } else {
                containerRef.current?.focus()
                setIsFocused(true)
              }
            }}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-mono transition-colors flex items-center gap-2 border shadow-xs cursor-pointer",
              isFocused
                ? "bg-primary/10 text-primary border-primary/50 font-bold"
                : "bg-background text-muted-foreground border-border hover:text-foreground hover:bg-muted"
            )}
            title={
              isFocused
                ? "Foco 2D ativo: scroll do mouse dá zoom sem rolar a página (clique ou Esc para desfocar)"
                : "Clique para ativar foco no desenho 2D"
            }
          >
            <Focus className="size-3.5" />
            <span className={cn("size-1.5 rounded-full", isFocused ? "bg-primary animate-pulse" : "bg-muted-foreground")} />
            <span>{isFocused ? "Foco Ativo" : "Focar 2D"}</span>
          </button>

          <div className="flex items-center bg-background border border-border rounded-xl p-1 gap-1 shadow-xs">
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors flex items-center gap-1.5",
                showGrid
                  ? "bg-muted text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Alternar grade milimetrada"
            >
              <Grid className="size-3.5" />
              <span className="hidden lg:inline">Grade</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDimensions((v) => !v)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors flex items-center gap-1.5",
                showDimensions
                  ? "bg-primary/15 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Alternar cotas técnicas ABNT"
            >
              <Eye className="size-3.5" />
              <span className="hidden lg:inline">Cotas</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCG((v) => !v)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors flex items-center gap-1.5",
                showCG
                  ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Alternar linha de prumo e Centro de Gravidade (CG)"
            >
              <Crosshair className="size-3.5" />
              <span className="hidden lg:inline">CG</span>
            </button>
          </div>

          {viewMode === "top_isolation" && (
            <button
              type="button"
              onClick={() => onOpenExplanation?.("outrigger_p3")}
              className="px-3 py-1.5 rounded-xl text-[11px] font-mono bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/50 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs font-semibold"
              title={`Entenda como a reação máxima de ${liveOutriggers.maxReactionT.toFixed(1)} tf na patola ${liveOutriggers.criticalPadCode} é calculada`}
            >
              <ShieldAlert className="size-3.5 text-red-600 dark:text-red-400" />
              <span>
                Patola {liveOutriggers.criticalPadCode} ({liveOutriggers.maxReactionT.toFixed(1)} tf) (?)
              </span>
            </button>
          )}

          <div className="flex items-center bg-background border border-border rounded-xl p-1 gap-1 shadow-xs">
            <button
              type="button"
              onClick={exportSVG}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono text-muted-foreground hover:text-primary hover:bg-muted transition-colors flex items-center gap-1.5 font-semibold"
              title="Exportar croqui vetorial SVG"
            >
              <Download className="size-3.5 text-primary" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={exportPNG}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono text-muted-foreground hover:text-primary hover:bg-muted transition-colors flex items-center gap-1 border-l border-border pl-2 font-semibold"
              title="Exportar croqui em alta resolução PNG (2x)"
            >
              <span>PNG</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-[11px] font-mono transition-colors flex items-center gap-1.5 border shadow-xs cursor-pointer font-semibold",
              isFullscreen
                ? "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
                : "bg-background text-foreground border-border hover:text-primary hover:bg-muted"
            )}
            title={
              isFullscreen
                ? "Sair do Modo Tela Cheia (Esc)"
                : "Expandir croqui CAD em Tela Cheia (Modo Projetor)"
            }
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="size-3.5" />
                <span>Sair Tela Cheia</span>
              </>
            ) : (
              <>
                <Maximize2 className="size-3.5 text-primary" />
                <span>Modo Projetor</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        tabIndex={0}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative w-full overflow-hidden bg-slate-50 dark:bg-zinc-950 outline-none transition-all duration-150",
          isFullscreen
            ? "flex-1 min-h-0 max-h-none"
            : "aspect-[16/10] min-h-[440px] max-h-[620px]",
          isFocused
            ? "ring-2 ring-primary/60 shadow-inner"
            : "border-t border-border",
          isDragging ? "cursor-grabbing" : "cursor-grab",
          showGrid && "bg-grid-cad-dense"
        )}
      >
        <svg
          ref={svgRef}
          viewBox={`${currentX} ${currentY} ${currentW} ${currentH}`}
          className="w-full h-full select-none"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern
              id="soilHatch"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke={palette.hatchStroke} strokeWidth="1.2" />
            </pattern>

            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={palette.amberStroke} />
            </marker>

            <marker
              id="arrowSky"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={palette.skyDim} />
            </marker>

            <marker
              id="arrowMuted"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={palette.mutedText} />
            </marker>

            <g id="trafficCone">
              <polygon points="0,-10 6,10 -6,10" fill="#f97316" />
              <polygon points="0,-10 3.5,0 -3.5,0" fill="#ea580c" />
              <polygon points="-2.5,-2 2.5,-2 3.8,3 -3.8,3" fill="#ffffff" />
              <rect x="-8" y="10" width="16" height="3" fill="#18181b" rx="1" />
            </g>
          </defs>

          {viewMode === "elevation" && (
            <g id="viewElevation">
              <line x1="28" y1={Y_GROUND} x2={SVG_W - 28} y2={Y_GROUND} stroke={palette.groundStroke} strokeWidth="2" />
              <rect x="28" y={Y_GROUND} width={SVG_W - 56} height="18" fill="url(#soilHatch)" opacity="0.65" />
              <text x="38" y={Y_GROUND + 34} fill={palette.mutedText} fontSize="12" fontWeight="700" letterSpacing="0.3" fontFamily="JetBrains Mono, monospace">
                NÍVEL DO SOLO (0.00 m) · DORMENTES DE DISTRIBUIÇÃO DE CARGA
              </text>

              <rect x={X_PIVOT - 180} y={Y_GROUND - 7} width="44" height="7" fill="#3f3f46" stroke="#18181b" strokeWidth="1" rx="1" />
              <rect x={X_PIVOT + 130} y={Y_GROUND - 7} width="44" height="7" fill="#3f3f46" stroke="#18181b" strokeWidth="1" rx="1" />

              <rect x={X_PIVOT - 163} y={Y_GROUND - 26} width="10" height="19" fill="#27272a" stroke="#52525b" strokeWidth="1" />
              <rect x={X_PIVOT - 161} y={Y_GROUND - 16} width="6" height="10" fill="#94a3b8" />
              <rect x={X_PIVOT + 147} y={Y_GROUND - 26} width="10" height="19" fill="#27272a" stroke="#52525b" strokeWidth="1" />
              <rect x={X_PIVOT + 149} y={Y_GROUND - 16} width="6" height="10" fill="#94a3b8" />

              <line x1={X_PIVOT - 158} y1={Y_GROUND - 26} x2={X_PIVOT - 100} y2={Y_GROUND - 44} stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
              <line x1={X_PIVOT + 152} y1={Y_GROUND - 26} x2={X_PIVOT + 95} y2={Y_GROUND - 44} stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />

              <rect x={X_PIVOT - 145} y={Y_GROUND - 48} width="265" height="24" fill="#18181b" stroke="#52525b" strokeWidth="1.5" rx="2" />
              <rect x={X_PIVOT - 145} y={Y_GROUND - 36} width="16" height="12" fill="#f59e0b" opacity="0.9" />
              <rect x={X_PIVOT + 105} y={Y_GROUND - 36} width="15" height="12" fill="#f59e0b" opacity="0.9" />

              <path
                d={`M ${X_PIVOT + 75} ${Y_GROUND - 48} L ${X_PIVOT + 120} ${Y_GROUND - 48} L ${X_PIVOT + 115} ${Y_GROUND - 76} L ${X_PIVOT + 85} ${Y_GROUND - 76} L ${X_PIVOT + 75} ${Y_GROUND - 48} Z`}
                fill="#27272a"
                stroke="#52525b"
                strokeWidth="1.5"
              />
              <polygon
                points={`${X_PIVOT + 88},${Y_GROUND - 73} ${X_PIVOT + 112},${Y_GROUND - 73} ${X_PIVOT + 114},${Y_GROUND - 55} ${X_PIVOT + 84},${Y_GROUND - 55}`}
                fill="#0284c7"
                opacity="0.65"
              />

              {[-120, -78, -36, 10, 52].map((xOffset, i) => (
                <g key={i} transform={`translate(${X_PIVOT + xOffset}, ${Y_GROUND - 14})`}>
                  <circle r="13.5" fill="#09090b" stroke="#3f3f46" strokeWidth="2" />
                  <circle r="8.5" fill="#18181b" stroke="#71717a" strokeWidth="1.2" />
                  <circle r="3.5" fill="#a1a1aa" />
                  <circle r="5.5" fill="none" stroke="#52525b" strokeDasharray="1.5 1.5" />
                </g>
              ))}

              <circle cx={X_PIVOT} cy={Y_GROUND - 48} r="26" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
              <line x1={X_PIVOT - 26} y1={Y_GROUND - 48} x2={X_PIVOT + 26} y2={Y_GROUND - 48} stroke="#f59e0b" strokeWidth="2.5" />

              <path
                d={`M ${X_PIVOT - 95} ${Y_GROUND - 52} L ${X_PIVOT - 95} ${Y_PIVOT - 22} L ${X_PIVOT - 52} ${Y_PIVOT - 26} L ${X_PIVOT + 32} ${Y_PIVOT - 10} L ${X_PIVOT + 32} ${Y_GROUND - 52} Z`}
                fill="#18181b"
                stroke="#3f3f46"
                strokeWidth="1.5"
              />
              <rect x={X_PIVOT - 92} y={Y_PIVOT - 18} width="38" height="42" fill="#27272a" stroke="#f59e0b" strokeWidth="1" rx="1" />
              <text x={X_PIVOT - 73} y={Y_PIVOT + 6} fill="#fbbf24" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                CONTRAPESO
              </text>

              <rect x={X_PIVOT - 15} y={Y_PIVOT - 28} width="44" height="28" fill="#27272a" stroke="#52525b" strokeWidth="1.2" rx="2" />
              <polygon
                points={`${X_PIVOT + 5},${Y_PIVOT - 24} ${X_PIVOT + 25},${Y_PIVOT - 24} ${X_PIVOT + 25},${Y_PIVOT - 6} ${X_PIVOT - 2},${Y_PIVOT - 6}`}
                fill="#0284c7"
                opacity="0.7"
              />

              <line
                x1={X_PIVOT + 15}
                y1={Y_PIVOT + 18}
                x2={X_PIVOT + 42 * cosTheta}
                y2={Y_PIVOT - 42 * sinTheta}
                stroke="#334155"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <line
                x1={X_PIVOT + 32 * cosTheta}
                y1={Y_PIVOT - 32 * sinTheta}
                x2={X_PIVOT + 75 * cosTheta}
                y2={Y_PIVOT - 75 * sinTheta}
                stroke={palette.pistonRod}
                strokeWidth="5"
                strokeLinecap="round"
              />

              <line x1={X_PIVOT} y1={Y_PIVOT} x2={X_TIP} y2={Y_TIP} stroke="#18181b" strokeWidth="22" strokeLinecap="square" />
              <line x1={X_PIVOT} y1={Y_PIVOT} x2={X_TIP} y2={Y_TIP} stroke="#f59e0b" strokeWidth="18" strokeLinecap="square" />
              <line x1={X_PIVOT} y1={Y_PIVOT} x2={X_TIP} y2={Y_TIP} stroke="#d97706" strokeWidth="10" strokeLinecap="square" />
              <line x1={X_PIVOT} y1={Y_PIVOT} x2={X_TIP} y2={Y_TIP} stroke="#fef08a" strokeWidth="2" strokeDasharray="6 8" />

              <circle cx={X_TIP} cy={Y_TIP} r="9" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
              <circle cx={X_TIP} cy={Y_TIP} r="4" fill="#94a3b8" />

              <line x1={X_TIP - 3.5} y1={Y_TIP} x2={X_LOAD - 3.5} y2={Y_HOOK - 16} stroke={palette.steelCable} strokeWidth="1.5" strokeDasharray="4 2" />
              <line x1={X_TIP + 3.5} y1={Y_TIP} x2={X_LOAD + 3.5} y2={Y_HOOK - 16} stroke={palette.steelCable} strokeWidth="1.5" strokeDasharray="4 2" />

              <rect x={X_LOAD - 11} y={Y_HOOK - 16} width="22" height="24" fill="#f59e0b" stroke="#18181b" strokeWidth="1.5" rx="2" />
              <line x1={X_LOAD - 8} y1={Y_HOOK - 10} x2={X_LOAD + 8} y2={Y_HOOK - 10} stroke="#18181b" strokeWidth="2" />
              <line x1={X_LOAD - 8} y1={Y_HOOK - 4} x2={X_LOAD + 8} y2={Y_HOOK - 4} stroke="#18181b" strokeWidth="2" />
              <circle cx={X_LOAD} cy={Y_HOOK - 4} r="3" fill="#18181b" />
              <path d={`M ${X_LOAD} ${Y_HOOK + 8} C ${X_LOAD - 10} ${Y_HOOK + 14}, ${X_LOAD - 7} ${Y_HOOK + 22}, ${X_LOAD} ${Y_HOOK + 22} C ${X_LOAD + 8} ${Y_HOOK + 22}, ${X_LOAD + 9} ${Y_HOOK + 16}, ${X_LOAD + 6} ${Y_HOOK + 12}`} fill="none" stroke={palette.steelCable} strokeWidth="3" strokeLinecap="round" />

              <line x1={X_LOAD} y1={Y_HOOK + 22} x2={X_LOAD - loadW_px / 2 + 6} y2={Y_LOAD_TOP} stroke={palette.greenDim} strokeWidth="2.5" />
              <line x1={X_LOAD} y1={Y_HOOK + 22} x2={X_LOAD + loadW_px / 2 - 6} y2={Y_LOAD_TOP} stroke={palette.greenDim} strokeWidth="2.5" />

              <rect x={X_LOAD - loadW_px / 2} y={Y_LOAD_TOP} width={loadW_px} height={loadH_px} fill="#1e293b" stroke="#475569" strokeWidth="1.8" rx="3" />
              <rect x={X_LOAD - loadW_px / 2 + 5} y={Y_LOAD_TOP + 5} width={loadW_px - 10} height={loadH_px - 10} fill="#0f172a" stroke="#334155" strokeWidth="1" rx="1" />
              <circle cx={X_LOAD - loadW_px / 2 + 6} cy={Y_LOAD_TOP} r="3" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
              <circle cx={X_LOAD + loadW_px / 2 - 6} cy={Y_LOAD_TOP} r="3" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />

              {showCG && (() => {
                const cgShiftPx = ((Math.min(65, Math.max(35, cgOffsetPct)) - 50) / 15) * (loadW_px * 0.28)
                const cgX = X_LOAD + cgShiftPx
                return (
                  <g>
                    <line x1={cgX} y1={Y_TIP} x2={cgX} y2={Y_GROUND} stroke={palette.amberStroke} strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
                    <circle cx={cgX} cy={Y_LOAD_TOP + loadH_px / 2} r="8.5" fill="#09090b" stroke="#f59e0b" strokeWidth="1.5" />
                    <path d={`M ${cgX} ${Y_LOAD_TOP + loadH_px / 2 - 8.5} A 8.5 8.5 0 0 1 ${cgX + 8.5} ${Y_LOAD_TOP + loadH_px / 2} L ${cgX} ${Y_LOAD_TOP + loadH_px / 2} Z`} fill="#f59e0b" />
                    <path d={`M ${cgX} ${Y_LOAD_TOP + loadH_px / 2 + 8.5} A 8.5 8.5 0 0 1 ${cgX - 8.5} ${Y_LOAD_TOP + loadH_px / 2} L ${cgX} ${Y_LOAD_TOP + loadH_px / 2} Z`} fill="#f59e0b" />
                    {cgOffsetPct !== 50 && (
                      <text x={cgX} y={Y_LOAD_TOP - 8} fill={palette.amberDim} fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                        CG {cgOffsetPct}/{100 - cgOffsetPct}%
                      </text>
                    )}
                  </g>
                )
              })()}

              {(() => {
                const tagW = 300
                const tagH = 60
                const tagX = Math.min(SVG_W - tagW / 2 - 36, Math.max(X_PIVOT + 270, X_LOAD))
                const tagY = Y_GROUND + 102
                return (
                  <g>
                    <line
                      x1={X_LOAD}
                      y1={Y_LOAD_BOTTOM}
                      x2={tagX}
                      y2={tagY}
                      stroke={palette.calloutBorder}
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                    />
                    <rect
                      x={tagX - tagW / 2}
                      y={tagY}
                      width={tagW}
                      height={tagH}
                      rx="8"
                      fill={palette.calloutBg}
                      stroke={palette.amberStroke}
                      strokeWidth="1.6"
                    />
                    <text
                      x={tagX}
                      y={tagY + 24}
                      fill={palette.titleText}
                      fontSize="13.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="Space Grotesk, sans-serif"
                    >
                      {(loadDescription || "Peça a Içar").length > 26
                        ? `${(loadDescription || "Peça a Içar").slice(0, 25)}…`
                        : loadDescription || "Peça a Içar"}
                    </text>
                    <text
                      x={tagX}
                      y={tagY + 46}
                      fill={palette.amberDim}
                      fontSize="12.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      PESO LÍQUIDO: {formatKg(loadWeightKg)}
                    </text>
                  </g>
                )
              })()}

              {showDimensions && (
                <g id="dimElevation">
                  <line x1={X_PIVOT} y1={Y_GROUND + 66} x2={X_LOAD} y2={Y_GROUND + 66} stroke={palette.amberStroke} strokeWidth="1.6" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                  <rect
                    x={X_PIVOT + (X_LOAD - X_PIVOT) / 2 - 84}
                    y={Y_GROUND + 51}
                    width="168"
                    height="30"
                    rx="7"
                    fill={palette.calloutBg}
                    stroke={palette.amberStroke}
                    strokeWidth="1.5"
                  />
                  <text x={X_PIVOT + (X_LOAD - X_PIVOT) / 2} y={Y_GROUND + 70.5} fill={palette.amberDim} fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    RAIO = {validRadiusM.toFixed(2)} m
                  </text>

                  {(() => {
                    const dimHX = Math.min(SVG_W - 150, Math.max(X_TIP + 52, X_LOAD + loadW_px / 2 + 38))
                    const dimHY = Y_TIP + (Y_GROUND - Y_TIP) / 2
                    return (
                      <g>
                        <line x1={dimHX} y1={Y_TIP} x2={dimHX} y2={Y_GROUND} stroke={palette.skyDim} strokeWidth="1.6" markerStart="url(#arrowSky)" markerEnd="url(#arrowSky)" />
                        <rect x={dimHX + 12} y={dimHY - 15} width="124" height="30" rx="7" fill={palette.calloutBg} stroke={palette.skyDim} strokeWidth="1.5" />
                        <text x={dimHX + 74} y={dimHY + 4.5} fill={palette.skyDim} fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                          H = {tipHeightM.toFixed(2)} m
                        </text>
                      </g>
                    )
                  })()}

                  <path d={`M ${X_PIVOT + 54} ${Y_PIVOT} A 54 54 0 0 0 ${X_PIVOT + 54 * cosTheta} ${Y_PIVOT - 54 * sinTheta}`} fill="none" stroke={palette.amberStroke} strokeWidth="1.8" />
                  <text x={X_PIVOT + 64} y={Y_PIVOT - 16} fill={palette.amberDim} fontSize="13.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                    {thetaDeg.toFixed(1)}°
                  </text>

                  {(() => {
                    const midX = X_PIVOT + (X_TIP - X_PIVOT) * 0.5
                    const midY = Y_PIVOT + (Y_TIP - Y_PIVOT) * 0.5
                    const rot = -thetaDeg + (thetaDeg > 90 ? 180 : 0)
                    return (
                      <g transform={`translate(${midX}, ${midY}) rotate(${rot})`}>
                        <rect x="-88" y="-46" width="176" height="30" rx="7" fill={palette.calloutBg} stroke={palette.amberStroke} strokeWidth="1.5" />
                        <text x="0" y="-26.5" fill={palette.amberDim} fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                          LANÇA = {validBoomM.toFixed(2)} m
                        </text>
                      </g>
                    )
                  })()}
                </g>
              )}

              {obsCalc && (
                <g id="obstacleOverlay">
                  <rect
                    x={obsCalc.xObs - obsCalc.wObsPx / 2}
                    y={obsCalc.yObsTop}
                    width={obsCalc.wObsPx}
                    height={obsCalc.hObsPx}
                    fill={obsCalc.isCollision ? "rgba(220, 38, 38, 0.25)" : "rgba(100, 116, 139, 0.35)"}
                    stroke={obsCalc.isCollision ? "#dc2626" : "#64748b"}
                    strokeWidth="2"
                    rx="2"
                  />
                  <line
                    x1={obsCalc.xObs - obsCalc.wObsPx / 2}
                    y1={obsCalc.yObsTop + obsCalc.hObsPx * 0.3}
                    x2={obsCalc.xObs + obsCalc.wObsPx / 2}
                    y2={obsCalc.yObsTop + obsCalc.hObsPx * 0.5}
                    stroke={obsCalc.isCollision ? "#ef4444" : "#64748b"}
                    strokeWidth="1.2"
                  />
                  <line
                    x1={obsCalc.xObs - obsCalc.wObsPx / 2}
                    y1={obsCalc.yObsTop + obsCalc.hObsPx * 0.65}
                    x2={obsCalc.xObs + obsCalc.wObsPx / 2}
                    y2={obsCalc.yObsTop + obsCalc.hObsPx * 0.85}
                    stroke={obsCalc.isCollision ? "#ef4444" : "#64748b"}
                    strokeWidth="1.2"
                  />

                  {obsCalc.distM <= validRadiusM && (
                    <line
                      x1={obsCalc.xObs}
                      y1={obsCalc.yObsTop}
                      x2={obsCalc.xObs}
                      y2={obsCalc.yBoomBottomAtObs}
                      stroke={obsCalc.isCollision ? "#dc2626" : "#16a34a"}
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}

                  <g transform={`translate(${SVG_W - 368}, 22)`}>
                    <rect
                      x="0"
                      y="0"
                      width="338"
                      height="64"
                      rx="8"
                      fill={palette.calloutBg}
                      stroke={obsCalc.isCollision ? "#dc2626" : "#16a34a"}
                      strokeWidth="1.8"
                    />
                    <rect
                      x="0"
                      y="0"
                      width="7"
                      height="64"
                      rx="3"
                      fill={obsCalc.isCollision ? "#dc2626" : "#16a34a"}
                    />
                    <text
                      x="18"
                      y="26"
                      fill={obsCalc.isCollision ? "#dc2626" : palette.greenDim}
                      fontSize="13"
                      fontWeight="bold"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {obsCalc.isCollision
                        ? "⚠️ COLISÃO / INTERFERÊNCIA NO OBSTÁCULO"
                        : `✓ FOLGA LIVRE NA LANÇA: +${obsCalc.clearanceM.toFixed(2)} m`}
                    </text>
                    <text
                      x="18"
                      y="48"
                      fill={palette.subText}
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {obsCalc.isCollision
                        ? `Obstáculo D=${obsCalc.distM.toFixed(1)}m · H=${obsCalc.hObsM.toFixed(1)}m (eleve a lança)`
                        : `Obstáculo a D=${obsCalc.distM.toFixed(1)}m com H=${obsCalc.hObsM.toFixed(1)}m (mín. 0,50m)`}
                    </text>
                  </g>
                </g>
              )}

              <text x="38" y="42" fill={palette.titleText} fontSize="16.5" fontWeight="bold" letterSpacing="0.3" fontFamily="Space Grotesk, sans-serif">
                {craneModel.toUpperCase()} · ESTUDO DE ELEVAÇÃO LATERAL
              </text>
              <text x="38" y="68" fill={palette.subText} fontSize="12.5" fontWeight="700" letterSpacing="0.3" fontFamily="JetBrains Mono, monospace">
                CAPACIDADE NO RAIO: {formatKg(capacityAtRadiusKg)}   ·   CARGA BRUTA TOTAL: {formatKg(grossWeightKg)}
              </text>
            </g>
          )}

          {viewMode === "top_isolation" && (() => {
            const safeIsoRadiusPx = Math.max(188, Math.min(228, isolationRadiusPx))
            return (
              <g id="viewTopIsolation">
                <line x1={TOP_CX - 250} y1={TOP_CY} x2={TOP_CX + 460} y2={TOP_CY} stroke={palette.axisDash} strokeWidth="1.2" strokeDasharray="4 4" />
                <line x1={TOP_CX} y1={TOP_CY - 220} x2={TOP_CX} y2={TOP_CY + 220} stroke={palette.axisDash} strokeWidth="1.2" strokeDasharray="4 4" />

                <circle
                  cx={TOP_CX}
                  cy={TOP_CY}
                  r={safeIsoRadiusPx}
                  fill={isDark ? "rgba(245, 158, 11, 0.04)" : "rgba(245, 158, 11, 0.08)"}
                  stroke={palette.amberStroke}
                  strokeWidth="2.2"
                  strokeDasharray="6 5"
                />

                <circle
                  cx={TOP_CX}
                  cy={TOP_CY}
                  r={operationRadiusPx}
                  fill="none"
                  stroke={palette.skyDim}
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  opacity="0.85"
                />

                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
                  const rad = (deg * Math.PI) / 180
                  const cx = TOP_CX + safeIsoRadiusPx * Math.cos(rad)
                  const cy = TOP_CY + safeIsoRadiusPx * Math.sin(rad)
                  return (
                    <g key={deg} transform={`translate(${cx}, ${cy})`}>
                      <use href="#trafficCone" />
                    </g>
                  )
                })}

                <g transform={`translate(${TOP_CX - 245}, ${TOP_CY - 115})`}>
                  <rect x="0" y="0" width="56" height="230" fill="#1e293b" stroke="#475569" strokeWidth="1.4" rx="3" />
                  <rect x="2" y="172" width="52" height="54" fill="#334155" stroke="#64748b" strokeWidth="1" rx="2" />
                  <rect x="8" y="202" width="40" height="16" fill="#0284c7" opacity="0.55" />
                  {[-10, 10, 115, 145, 175].map((yP, i) => (
                    <g key={i}>
                      <rect x="-8" y={yP} width="8" height="20" fill="#09090b" rx="2" />
                      <rect x="56" y={yP} width="8" height="20" fill="#09090b" rx="2" />
                    </g>
                  ))}
                  <text x="28" y="88" fill="#f8fafc" fontSize="10.5" fontWeight="bold" textAnchor="middle" transform="rotate(-90 28 88)" fontFamily="JetBrains Mono, monospace">
                    CAMINHÃO DE APOIO
                  </text>
                </g>

                <g
                  id="outriggerP1"
                  onClick={() => onOpenExplanation?.("outrigger_p3")}
                  style={{ cursor: "pointer" }}
                >
                  <line x1={TOP_CX - 24} y1={TOP_CY - 60} x2={TOP_CX - 85} y2={TOP_CY - 85} stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
                  <rect
                    x={TOP_CX - 105}
                    y={TOP_CY - 105}
                    width="36"
                    height="36"
                    fill="#3f3f46"
                    stroke={liveOutriggers.criticalPadCode === "P1" ? "#dc2626" : "#71717a"}
                    strokeWidth={liveOutriggers.criticalPadCode === "P1" ? "2.5" : "1.4"}
                    rx="2"
                  />
                  <circle
                    cx={TOP_CX - 87}
                    cy={TOP_CY - 87}
                    r="10"
                    fill="#18181b"
                    stroke={liveOutriggers.criticalPadCode === "P1" ? "#dc2626" : "#f59e0b"}
                    strokeWidth="2"
                  />
                  <rect
                    x={TOP_CX - 174}
                    y={TOP_CY - 142}
                    width="162"
                    height="28"
                    rx="6"
                    fill={palette.calloutBg}
                    stroke={liveOutriggers.criticalPadCode === "P1" ? "#dc2626" : palette.amberStroke}
                    strokeWidth="1.5"
                  />
                  <text
                    x={TOP_CX - 93}
                    y={TOP_CY - 123.5}
                    fill={liveOutriggers.criticalPadCode === "P1" ? (isDark ? "#f87171" : "#b91c1c") : palette.amberDim}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    DE (P1): {liveOutriggers.rDE.toFixed(1)} tf{liveOutriggers.criticalPadCode === "P1" ? " ★" : ""}
                  </text>
                </g>

                <g
                  id="outriggerP2"
                  onClick={() => onOpenExplanation?.("outrigger_p3")}
                  style={{ cursor: "pointer" }}
                >
                  <line x1={TOP_CX + 24} y1={TOP_CY - 60} x2={TOP_CX + 85} y2={TOP_CY - 85} stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
                  <rect
                    x={TOP_CX + 69}
                    y={TOP_CY - 105}
                    width="36"
                    height="36"
                    fill="#3f3f46"
                    stroke={liveOutriggers.criticalPadCode === "P2" ? "#dc2626" : "#71717a"}
                    strokeWidth={liveOutriggers.criticalPadCode === "P2" ? "2.5" : "1.4"}
                    rx="2"
                  />
                  <circle
                    cx={TOP_CX + 87}
                    cy={TOP_CY - 87}
                    r="10"
                    fill="#18181b"
                    stroke={liveOutriggers.criticalPadCode === "P2" ? "#dc2626" : "#f59e0b"}
                    strokeWidth="2"
                  />
                  <rect
                    x={TOP_CX + 12}
                    y={TOP_CY - 142}
                    width="162"
                    height="28"
                    rx="6"
                    fill={palette.calloutBg}
                    stroke={liveOutriggers.criticalPadCode === "P2" ? "#dc2626" : palette.amberStroke}
                    strokeWidth="1.5"
                  />
                  <text
                    x={TOP_CX + 93}
                    y={TOP_CY - 123.5}
                    fill={liveOutriggers.criticalPadCode === "P2" ? (isDark ? "#f87171" : "#b91c1c") : palette.amberDim}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    DD (P2): {liveOutriggers.rDD.toFixed(1)} tf{liveOutriggers.criticalPadCode === "P2" ? " ★" : ""}
                  </text>
                </g>

                <g
                  id="outriggerP4"
                  onClick={() => onOpenExplanation?.("outrigger_p3")}
                  style={{ cursor: "pointer" }}
                >
                  <title>Clique para ver a memória de cálculo das reações de patola (CIRIA C703)</title>
                  <line x1={TOP_CX + 24} y1={TOP_CY + 60} x2={TOP_CX + 85} y2={TOP_CY + 85} stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
                  <rect
                    x={TOP_CX + 69}
                    y={TOP_CY + 69}
                    width="36"
                    height="36"
                    fill="#3f3f46"
                    stroke={liveOutriggers.criticalPadCode === "P4" ? "#dc2626" : "#71717a"}
                    strokeWidth={liveOutriggers.criticalPadCode === "P4" ? "2.5" : "1.4"}
                    rx="2"
                  />
                  <circle
                    cx={TOP_CX + 87}
                    cy={TOP_CY + 87}
                    r="10"
                    fill="#18181b"
                    stroke={liveOutriggers.criticalPadCode === "P4" ? "#dc2626" : "#f59e0b"}
                    strokeWidth="2"
                  />
                  <rect
                    x={TOP_CX + 12}
                    y={TOP_CY + 114}
                    width="208"
                    height="28"
                    rx="6"
                    fill={palette.calloutBg}
                    stroke={liveOutriggers.criticalPadCode === "P4" ? "#dc2626" : palette.amberStroke}
                    strokeWidth="1.6"
                  />
                  <text
                    x={TOP_CX + 116}
                    y={TOP_CY + 132.5}
                    fill={liveOutriggers.criticalPadCode === "P4" ? (isDark ? "#f87171" : "#b91c1c") : palette.amberDim}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    TD (P4): {liveOutriggers.rTD.toFixed(1)} tf{liveOutriggers.criticalPadCode === "P4" ? " (CRÍTICA)" : ""}
                  </text>
                </g>

                <g
                  id="outriggerP3"
                  onClick={() => onOpenExplanation?.("outrigger_p3")}
                  style={{ cursor: "pointer" }}
                >
                  <line x1={TOP_CX - 24} y1={TOP_CY + 60} x2={TOP_CX - 85} y2={TOP_CY + 85} stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
                  <rect
                    x={TOP_CX - 105}
                    y={TOP_CY + 69}
                    width="36"
                    height="36"
                    fill="#3f3f46"
                    stroke={liveOutriggers.criticalPadCode === "P3" ? "#dc2626" : "#71717a"}
                    strokeWidth={liveOutriggers.criticalPadCode === "P3" ? "2.5" : "1.4"}
                    rx="2"
                  />
                  <circle
                    cx={TOP_CX - 87}
                    cy={TOP_CY + 87}
                    r="10"
                    fill="#18181b"
                    stroke={liveOutriggers.criticalPadCode === "P3" ? "#dc2626" : "#f59e0b"}
                    strokeWidth="2"
                  />
                  <rect
                    x={TOP_CX - 174}
                    y={TOP_CY + 114}
                    width="162"
                    height="28"
                    rx="6"
                    fill={palette.calloutBg}
                    stroke={liveOutriggers.criticalPadCode === "P3" ? "#dc2626" : palette.amberStroke}
                    strokeWidth="1.5"
                  />
                  <text
                    x={TOP_CX - 93}
                    y={TOP_CY + 132.5}
                    fill={liveOutriggers.criticalPadCode === "P3" ? (isDark ? "#f87171" : "#b91c1c") : palette.amberDim}
                    fontSize="12"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    TE (P3): {liveOutriggers.rTE.toFixed(1)} tf{liveOutriggers.criticalPadCode === "P3" ? " ★" : ""}
                  </text>
                </g>

                <rect x={TOP_CX - 28} y={TOP_CY - 110} width="56" height="220" fill="#18181b" stroke="#52525b" strokeWidth="1.5" rx="3" />
                <path
                  d={`M ${TOP_CX - 28} ${TOP_CY - 110} L ${TOP_CX + 28} ${TOP_CY - 110} L ${TOP_CX + 24} ${TOP_CY - 70} L ${TOP_CX - 24} ${TOP_CY - 70} Z`}
                  fill="#27272a"
                  stroke="#71717a"
                />
                <rect x={TOP_CX - 20} y={TOP_CY - 105} width="40" height="20" fill="#0284c7" opacity="0.55" rx="1" />

                {[-80, -45, -10, 40, 75].map((yOffset, i) => (
                  <g key={i}>
                    <rect x={TOP_CX - 36} y={TOP_CY + yOffset - 9} width="8" height="18" fill="#09090b" stroke="#3f3f46" strokeWidth="1" rx="2" />
                    <rect x={TOP_CX + 28} y={TOP_CY + yOffset - 9} width="8" height="18" fill="#09090b" stroke="#3f3f46" strokeWidth="1" rx="2" />
                  </g>
                ))}

                <circle cx={TOP_CX} cy={TOP_CY} r="32" fill="#27272a" stroke="#f59e0b" strokeWidth="2" />
                <rect x={TOP_CX - 24} y={TOP_CY - 16} width="16" height="32" fill="#3f3f46" stroke="#f59e0b" strokeWidth="1" rx="1" />
                <text x={TOP_CX - 16} y={TOP_CY + 4} fill="#fbbf24" fontSize="8" fontWeight="bold" textAnchor="middle" transform={`rotate(-90 ${TOP_CX - 16} ${TOP_CY + 4})`} fontFamily="JetBrains Mono, monospace">
                  CONTRAPESO
                </text>

                <line x1={TOP_CX} y1={TOP_CY} x2={loadTopX} y2={loadTopY} stroke="#18181b" strokeWidth="14" strokeLinecap="round" />
                <line x1={TOP_CX} y1={TOP_CY} x2={loadTopX} y2={loadTopY} stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
                <line x1={TOP_CX} y1={TOP_CY} x2={loadTopX} y2={loadTopY} stroke="#fef08a" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx={loadTopX} cy={loadTopY} r="8" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />

                <g transform={`translate(${loadTopX}, ${loadTopY})`}>
                  <rect x="-52" y="-32" width="104" height="64" fill="#1e293b" stroke="#475569" strokeWidth="1.5" rx="3" />
                  <rect x="-46" y="-26" width="92" height="52" fill="#0f172a" stroke="#334155" strokeWidth="1" />

                  {[-48, 42].map((xP) =>
                    [-28, 22].map((yP) => (
                      <circle key={`${xP}-${yP}`} cx={xP + 3} cy={yP + 3} r="3.5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
                    ))
                  )}

                  {showCG && (
                    <g>
                      <circle cx="0" cy="-4" r="8" fill="#09090b" stroke="#f59e0b" strokeWidth="1.5" />
                      <path d="M 0 -12 A 8 8 0 0 1 8 -4 L 0 -4 Z" fill="#f59e0b" />
                      <path d="M 0 4 A 8 8 0 0 1 -8 -4 L 0 -4 Z" fill="#f59e0b" />
                      <text x="0" y="18" fill="#fde047" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                        CG CARGA
                      </text>
                    </g>
                  )}

                  <rect x="-106" y="40" width="212" height="28" rx="6" fill={palette.calloutBg} stroke={palette.calloutBorder} strokeWidth="1.5" />
                  <text x="0" y="58.5" fill={palette.titleText} fontSize="12.5" fontWeight="bold" textAnchor="middle" fontFamily="Space Grotesk, sans-serif">
                    {(loadDescription || "Peça Suspensa").slice(0, 22)}
                  </text>
                </g>

                {showDimensions && (
                  <g id="dimTop">
                    <line x1={TOP_CX} y1={TOP_CY} x2={loadTopX} y2={loadTopY} stroke={palette.skyDim} strokeWidth="1.6" markerEnd="url(#arrowSky)" />
                    <rect x={TOP_CX + operationRadiusPx / 2 - 96} y={TOP_CY - 52} width="192" height="28" rx="6" fill={palette.calloutBg} stroke={palette.skyDim} strokeWidth="1.5" />
                    <text x={TOP_CX + operationRadiusPx / 2} y={TOP_CY - 33.5} fill={palette.skyDim} fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      RAIO R = {validRadiusM.toFixed(2)} m
                    </text>

                    <line
                      x1={TOP_CX}
                      y1={TOP_CY}
                      x2={TOP_CX + safeIsoRadiusPx * Math.cos(-Math.PI / 5)}
                      y2={TOP_CY + safeIsoRadiusPx * Math.sin(-Math.PI / 5)}
                      stroke={palette.amberStroke}
                      strokeWidth="1.6"
                      markerEnd="url(#arrow)"
                    />
                    <rect
                      x={SVG_W - 356}
                      y={SVG_H - 72}
                      width="320"
                      height="32"
                      rx="7"
                      fill={palette.calloutBg}
                      stroke={palette.amberStroke}
                      strokeWidth="1.5"
                    />
                    <text
                      x={SVG_W - 196}
                      y={SVG_H - 51.5}
                      fill={palette.amberDim}
                      fontSize="12.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      ISOLAMENTO NR-18 = {isolationRadiusM.toFixed(2)} m (R + 2,0m)
                    </text>

                    <line x1={TOP_CX - 87} y1={TOP_CY - 156} x2={TOP_CX + 87} y2={TOP_CY - 156} stroke={palette.mutedText} strokeWidth="1.4" markerStart="url(#arrowMuted)" markerEnd="url(#arrowMuted)" />
                    <rect x={TOP_CX - 134} y={TOP_CY - 190} width="268" height="26" rx="6" fill={palette.calloutBg} stroke={palette.calloutBorder} strokeWidth="1.2" />
                    <text x={TOP_CX} y={TOP_CY - 172.5} fill={palette.subText} fontSize="11.5" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      LARGURA DE PATOLAMENTO = 6,80 m
                    </text>
                  </g>
                )}

                <g transform={`translate(${SVG_W - 336}, 28)`}>
                  <rect x="0" y="0" width="304" height="78" fill={palette.calloutBg} stroke={palette.amberStroke} strokeWidth="1.6" rx="8" />
                  <rect x="0" y="0" width="7" height="78" fill={palette.amberStroke} rx="3" />
                  <text x="18" y="25" fill={palette.amberDim} fontSize="13" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                    ⚠️ ÁREA RESTRITA NR-18.14
                  </text>
                  <text x="18" y="47" fill={palette.titleText} fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    ISOLAMENTO PERIMETRAL COM CONES
                  </text>
                  <text x="18" y="66" fill={palette.mutedText} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                    PROIBIDA CIRCULAÇÃO DE PESSOAL
                  </text>
                </g>

                <g transform={`translate(${SVG_W - 64}, 158)`}>
                  <circle r="22" fill={palette.calloutBg} stroke={palette.calloutBorder} strokeWidth="1.4" />
                  <polygon points="0,-16 4.5,-2 0,0 -4.5,-2" fill="#dc2626" />
                  <polygon points="0,16 4.5,2 0,0 -4.5,2" fill={palette.mutedText} />
                  <text x="0" y="-27" fill="#dc2626" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    N
                  </text>
                </g>

                <text x="38" y="42" fill={palette.titleText} fontSize="16.5" fontWeight="bold" letterSpacing="0.3" fontFamily="Space Grotesk, sans-serif">
                  PLANTA BAIXA DE POSICIONAMENTO E ISOLAMENTO (NR-18.14)
                </text>
                <text x="38" y="68" fill={palette.amberDim} fontSize="12.5" fontWeight="700" letterSpacing="0.3" fontFamily="JetBrains Mono, monospace">
                  RAIO DE OPERAÇÃO R = {validRadiusM.toFixed(2)} m   ·   PERÍMETRO ISOLADO = {isolationRadiusM.toFixed(2)} m (R + 2,00m)
                </text>
              </g>
            )
          })()}

          {viewMode === "rigging_detail" && (
            <g id="viewRiggingDetail">
              <text x="38" y="42" fill={palette.titleText} fontSize="16.5" fontWeight="bold" letterSpacing="0.3" fontFamily="Space Grotesk, sans-serif">
                DETALHE ESTRUTURAL DA LINGADA · MEMORIAL DE CÁLCULO
              </text>
              <text x="38" y="68" fill={palette.subText} fontSize="12.5" fontWeight="700" letterSpacing="0.3" fontFamily="JetBrains Mono, monospace">
                {liveRigging.beamLabel}   ·   CARGA BRUTA: {formatKg(grossWeightKg)}   ·   NBR 15637
              </text>

              <g transform="translate(60, 56)">
                <line x1="460" y1="25" x2="460" y2="545" stroke={palette.axisDash} strokeWidth="1.2" strokeDasharray="4 4" />

                <g transform="translate(460, 48)">
                  <rect x="-24" y="-20" width="48" height="34" fill="#f59e0b" stroke="#18181b" strokeWidth="1.5" rx="3" />
                  <line x1="-18" y1="-12" x2="18" y2="-12" stroke="#18181b" strokeWidth="2.5" />
                  <line x1="-18" y1="-4" x2="18" y2="-4" stroke="#18181b" strokeWidth="2.5" />
                  <circle cx="0" cy="-4" r="4" fill="#18181b" />
                  <path d="M 0 14 C -14 20, -10 32, 0 32 C 12 32, 14 22, 9 17" fill="none" stroke={palette.steelCable} strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="0" cy="38" r="9" fill="none" stroke={palette.amberStroke} strokeWidth="3" />
                  <rect x="-11" y="36" width="22" height="4" fill="#475569" rx="1" />
                  <rect x="24" y="22" width="212" height="28" rx="6" fill={palette.calloutBg} stroke={palette.amberStroke} strokeWidth="1.4" />
                  <text x="130" y="40.5" fill={palette.amberDim} fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    MANILHA 1&quot; (CMT 8,5 t)
                  </text>
                </g>

                <line x1="460" y1="95" x2="230" y2="195" stroke="#9333ea" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="460" y1="95" x2="690" y2="195" stroke="#9333ea" strokeWidth="4.5" strokeLinecap="round" />

                <path d="M 460 138 A 43 43 0 0 1 432 128" fill="none" stroke={palette.amberStroke} strokeWidth="1.8" />
                <text x="398" y="142" fill={palette.amberDim} fontSize="13.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                  41°
                </text>

                <g transform="translate(24, 92)">
                  <rect x="0" y="0" width="292" height="64" fill={palette.calloutBg} stroke="#9333ea" strokeWidth="1.6" rx="8" />
                  <text x="14" y="26" fill={palette.purpleDim} fontSize="12.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                    {liveRigging.topLabel.slice(0, 28)}
                  </text>
                  <text x="14" y="48" fill={palette.subText} fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {liveRigging.topSub.slice(0, 32)}
                  </text>
                </g>

                <g id="spreaderBeam">
                  <rect x="210" y="195" width="500" height="32" fill="#f59e0b" stroke="#18181b" strokeWidth="2" rx="2" />
                  <line x1="210" y1="211" x2="710" y2="211" stroke="#d97706" strokeWidth="3" />
                  <rect x="206" y="191" width="8" height="40" fill="#18181b" rx="1" />
                  <rect x="706" y="191" width="8" height="40" fill="#18181b" rx="1" />
                  <circle cx="230" cy="195" r="7" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
                  <circle cx="690" cy="195" r="7" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
                  <rect x="290" y="197" width="340" height="28" fill="#18181b" stroke="#71717a" strokeWidth="1.2" rx="4" />
                  <text x="460" y="215.5" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                    {liveRigging.beamLabel.slice(0, 34)}
                  </text>
                </g>

                {showDimensions && (
                  <g>
                    <line x1="210" y1="176" x2="710" y2="176" stroke={palette.amberStroke} strokeWidth="1.6" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                    <rect x="360" y="150" width="200" height="28" rx="6" fill={palette.calloutBg} stroke={palette.amberStroke} strokeWidth="1.4" />
                    <text x="460" y="168.5" fill={palette.amberDim} fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      L = 5,00 m (NBR 8400)
                    </text>
                  </g>
                )}

                {[250, 390, 530, 670].map((xShackle, idx) => (
                  <g key={idx} transform={`translate(${xShackle}, 235)`}>
                    <circle cx="0" cy="0" r="7" fill="none" stroke={palette.steelCable} strokeWidth="2.5" />
                    <rect x="-8" y="-2" width="16" height="3.5" fill="#d97706" rx="1" />
                  </g>
                ))}
                <rect x="692" y="236" width="242" height="28" rx="6" fill={palette.calloutBg} stroke={palette.calloutBorder} strokeWidth="1.3" />
                <text x="813" y="254.5" fill={palette.subText} fontSize="11.5" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                  4x MANILHAS 7/8&quot; (CMT 6,5 t)
                </text>

                <line x1="250" y1="243" x2="230" y2="380" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
                <line x1="390" y1="243" x2="380" y2="380" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
                <line x1="530" y1="243" x2="540" y2="380" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
                <line x1="670" y1="243" x2="690" y2="380" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />

                <path d="M 250 274 A 30 30 0 0 1 236 270" fill="none" stroke={palette.amberStroke} strokeWidth="1.8" />
                <text x="204" y="274" fill={palette.amberDim} fontSize="13.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                  28°
                </text>

                <g transform="translate(-44, 282)">
                  <rect x="0" y="0" width="286" height="64" fill={palette.calloutBg} stroke="#16a34a" strokeWidth="1.6" rx="8" />
                  <text x="14" y="26" fill={palette.greenDim} fontSize="12.5" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
                    {liveRigging.bottomLabel.slice(0, 28)}
                  </text>
                  <text x="14" y="48" fill={palette.subText} fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {liveRigging.bottomSub.slice(0, 32)}
                  </text>
                </g>

                <g id="loadChiller" transform="translate(200, 380)">
                  <rect x="0" y="0" width="520" height="114" fill="#1e293b" stroke="#475569" strokeWidth="2" rx="4" />
                  <rect x="10" y="10" width="500" height="94" fill="#0f172a" stroke="#334155" strokeWidth="1" />

                  {[30, 80, 130, 180, 230, 280, 330, 380, 430].map((xG, i) => (
                    <rect key={i} x={xG} y="22" width="35" height="70" fill="#1e293b" stroke="#334155" strokeWidth="0.8" rx="1" />
                  ))}

                  {[30, 180, 340, 490].map((xEye, i) => (
                    <g key={i}>
                      <rect x={xEye - 7} y="-6" width="14" height="8" fill="#f59e0b" rx="1" />
                      <circle cx={xEye} cy="-2" r="3" fill="#0f172a" />
                    </g>
                  ))}

                  {showCG && (() => {
                    const detailCgX = 260 + ((Math.min(65, Math.max(35, cgOffsetPct)) - 50) / 15) * 145
                    return (
                      <g transform={`translate(${detailCgX}, 52)`}>
                        <circle cx="0" cy="0" r="10" fill="#09090b" stroke="#f59e0b" strokeWidth="2" />
                        <path d="M 0 -10 A 10 10 0 0 1 10 0 L 0 0 Z" fill="#f59e0b" />
                        <path d="M 0 10 A 10 10 0 0 1 -10 0 L 0 0 Z" fill="#f59e0b" />
                        <line x1="0" y1="-52" x2="0" y2="75" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
                        <text x="0" y="30" fill="#fde047" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                          {cgOffsetPct === 50 ? "CG (EQUIPAMENTO)" : `CG ${cgOffsetPct}/${100 - cgOffsetPct}%`}
                        </text>
                      </g>
                    )
                  })()}

                  <rect x="75" y="-42" width="370" height="32" rx="7" fill={palette.calloutBg} stroke={palette.calloutBorder} strokeWidth="1.6" />
                  <text x="260" y="-21" fill={palette.titleText} fontSize="13.5" fontWeight="bold" textAnchor="middle" fontFamily="Space Grotesk, sans-serif">
                    {(loadDescription || "Peça a Içar").slice(0, 24).toUpperCase()} · {formatKg(loadWeightKg)}
                  </text>
                </g>
              </g>

              <g transform={`translate(${SVG_W - 348}, 532)`}>
                <rect
                  x="0"
                  y="0"
                  width="320"
                  height="82"
                  fill={palette.calloutBg}
                  stroke={liveRigging.approved ? "#16a34a" : "#dc2626"}
                  strokeWidth="1.8"
                  rx="8"
                />
                <rect x="0" y="0" width="7" height="82" fill={liveRigging.approved ? "#16a34a" : "#dc2626"} rx="3" />
                <text
                  x="18"
                  y="26"
                  fill={liveRigging.approved ? palette.greenDim : "#dc2626"}
                  fontSize="12.5"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {liveRigging.approved ? "✓ CONJUNTO DE LINGADA APROVADO" : "⚠️ CINTA ACIMA DE 85% DO CMT"}
                </text>
                <text x="18" y="49" fill={palette.titleText} fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  FATOR SEGURANÇA FS ≥ 5:1 (NBR 15637)
                </text>
                <text x="18" y="70" fill={palette.mutedText} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  UTILIZAÇÃO MÁXIMA DAS CINTAS: {formatPercent(liveRigging.maxUtilPct)}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-muted/50 px-5 py-3.5 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: statusColor }} />
            <span className="text-muted-foreground font-semibold">TAXA OPERACIONAL:</span>
            <span
              className={cn(
                "font-bold font-data text-sm",
                safetyStatus === "CRITICAL" || utilizationRate > 100
                  ? "text-red-700 dark:text-red-400"
                  : safetyStatus === "ATTENTION" || utilizationRate > 75
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-emerald-700 dark:text-emerald-400"
              )}
            >
              {formatPercent(utilizationRate)}
            </span>
          </div>
          <span className="text-border">|</span>
          <span className="text-foreground font-data">
            <strong className="text-muted-foreground font-normal mr-1">ÂNGULO LANÇA:</strong>
            {thetaDeg.toFixed(1)}°
          </span>
          <span className="text-border">|</span>
          <span className="text-foreground font-data">
            <strong className="text-muted-foreground font-normal mr-1">ALT. PONTA:</strong>
            {tipHeightM.toFixed(2)} m
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={cn(
              "px-3.5 py-1.5 rounded-xl border font-mono text-[11px] font-bold flex items-center gap-2 shadow-2xs",
              safetyStatus === "CRITICAL" || utilizationRate > 100
                ? "bg-red-100 border-red-300 text-red-900 dark:bg-red-950/80 dark:border-red-500/50 dark:text-red-300"
                : safetyStatus === "ATTENTION" || utilizationRate > 75
                ? "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/80 dark:border-amber-500/50 dark:text-amber-300"
                : "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-950/80 dark:border-emerald-500/50 dark:text-emerald-300"
            )}
          >
            {safetyStatus === "CRITICAL" || utilizationRate > 100 ? (
              <>
                <ShieldAlert className="size-3.5 text-red-700 dark:text-red-400" />
                <span>SOBRECARGA CRÍTICA (&gt; 100%)</span>
              </>
            ) : safetyStatus === "ATTENTION" || utilizationRate > 75 ? (
              <>
                <AlertTriangle className="size-3.5 text-amber-700 dark:text-amber-400" />
                <span>IÇAMENTO EM ATENÇÃO ({formatPercent(utilizationRate)})</span>
              </>
            ) : (
              <>
                <ShieldCheck className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>CONFORME ASME B30.5 / NBR 15637</span>
              </>
            )}
          </div>

          <div
            className={cn(
              "hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-mono",
              isFocused
                ? "bg-primary/15 border-primary/50 text-foreground font-semibold"
                : "bg-background border-border text-muted-foreground"
            )}
          >
            <span className={cn("size-1.5 rounded-full", isFocused ? "bg-primary animate-pulse" : "bg-muted-foreground")} />
            <span>
              {isFocused
                ? "Foco 2D ativo · Scroll: Zoom · Arraste: Pan"
                : "Clique no croqui p/ focar"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
