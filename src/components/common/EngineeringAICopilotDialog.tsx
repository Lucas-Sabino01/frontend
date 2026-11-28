import * as React from "react"
import {
  Activity,
  Bot,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  FileCheck,
  FileText,
  KeyRound,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Wind,
} from "lucide-react"
import { formatKg, formatPercent } from "@/lib/format"
import {
  aiService,
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
  type AiChatMessage,
  type AiPlanContext,
} from "@/services/aiService"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export interface EngineeringAICopilotDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  planNumber?: number | string
  revision: number
  customerName: string
  address: string
  loadDesc: string
  loadWeightKg: number
  grossWeightKg: number
  craneModel: string
  boomLengthM: number
  operationRadiusM: number
  capacityAtRadiusKg: number
  utilizationRate: number
  safetyStatus: string
  windSpeedMs: number
  groundPressureTPerM2?: number
  soilCapacityTPerM2?: number
  onApplyArtData: (data: {
    artNumber?: string
    customerName?: string
    address?: string
    loadDesc?: string
    loadWeightKg?: number
    operationRadiusM?: number
    boomLengthM?: number
  }) => void
}

const QUICK_CHAT_PROMPTS = [
  "Analisar segurança completa desta operação",
  "O solo suporta se chover no canteiro?",
  "Qual o ângulo da lança e momento tombador atual?",
  "Qual o limite de vento e raio máximo seguro?",
]

export function EngineeringAICopilotDialog({
  open,
  onOpenChange,
  planNumber,
  revision,
  customerName,
  address,
  loadDesc,
  loadWeightKg,
  grossWeightKg,
  craneModel,
  boomLengthM,
  operationRadiusM,
  capacityAtRadiusKg,
  utilizationRate,
  safetyStatus,
  windSpeedMs,
  groundPressureTPerM2 = 15.2,
  soilCapacityTPerM2 = 18.0,
  onApplyArtData,
}: EngineeringAICopilotDialogProps) {
  const [activeTab, setActiveTab] = React.useState<"parecer" | "chat" | "art_parser">("parecer")

  const [apiKeyOpen, setApiKeyOpen] = React.useState(false)
  const [geminiKey, setGeminiKey] = React.useState<string>(() => getStoredGeminiApiKey())

  const [isGenerating, setIsGenerating] = React.useState(false)
  const [generatedReport, setGeneratedReport] = React.useState<string | null>(null)
  const [reportProvider, setReportProvider] = React.useState<string | null>(null)
  const [reportFallbackUsed, setReportFallbackUsed] = React.useState(true)
  const [showRawReport, setShowRawReport] = React.useState(false)

  const [chatInput, setChatInput] = React.useState("")
  const [chatSending, setChatSending] = React.useState(false)
  const [chatProvider, setChatProvider] = React.useState<string | null>(null)
  const [messages, setMessages] = React.useState<AiChatMessage[]>([
    {
      role: "assistant",
      text: "Olá! Sou o Copiloto Sênior de Engenharia LiftCore.\nEstou auditando os parâmetros reais deste estudo ao vivo (lança, raio, capacidade, vento e solo).\nClique em uma pergunta rápida acima ou digite qualquer dúvida técnica abaixo!",
    },
  ])
  const chatEndRef = React.useRef<HTMLDivElement>(null)

  const [artRawText, setArtRawText] = React.useState("")
  const [isParsingArt, setIsParsingArt] = React.useState(false)
  const [artProvider, setArtProvider] = React.useState<string | null>(null)
  const [parsedArt, setParsedArt] = React.useState<{
    artNumber: string
    customerName: string
    address: string
    loadDesc: string
    loadWeightKg: number
    operationRadiusM: number
    boomLengthM: number
    confidence: number
  } | null>(null)

  const planContext = React.useMemo<AiPlanContext>(() => {
    const rawNum = String(planNumber ?? "").trim()
    const formattedPlanNum = rawNum
      ? rawNum.toUpperCase().startsWith("PR-")
        ? rawNum
        : `PR-${rawNum}`
      : "PR-NOVO"

    return {
      planNumber: formattedPlanNum,
      revision,
      customerName: customerName || "Kaefer Rip Serviços Industriais Ltda",
      address: address || "Curitiba/PR",
      loadDesc: loadDesc || "Carga Industrial",
      loadWeightKg: Number(loadWeightKg) || 0,
      grossWeightKg: Number(grossWeightKg) || 0,
      craneModel: craneModel || "Guindaste All-Terrain",
      boomLengthM: Number(boomLengthM) || 15,
      operationRadiusM: Number(operationRadiusM) || 5,
      capacityAtRadiusKg: Number(capacityAtRadiusKg) || 5000,
      utilizationRate: Number(utilizationRate) || 0,
      safetyStatus: safetyStatus || "OK",
      windSpeedMs: Number(windSpeedMs) || 4.0,
      groundPressureTPerM2: Number(groundPressureTPerM2) || 15.2,
      soilCapacityTPerM2: Number(soilCapacityTPerM2) || 18.0,
    }
  }, [
    planNumber,
    revision,
    customerName,
    address,
    loadDesc,
    loadWeightKg,
    grossWeightKg,
    craneModel,
    boomLengthM,
    operationRadiusM,
    capacityAtRadiusKg,
    utilizationRate,
    safetyStatus,
    windSpeedMs,
    groundPressureTPerM2,
    soilCapacityTPerM2,
  ])

  const engineeringMetrics = React.useMemo(() => {
    const boom = Math.max(1, planContext.boomLengthM)
    const radius = Math.max(0.5, planContext.operationRadiusM)
    const cosTheta = Math.min(1, Math.max(0.08, radius / boom))
    const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI
    const tipHeightM = boom * Math.sin((angleDeg * Math.PI) / 180) + 1.8
    const momentTfM = (planContext.grossWeightKg / 1000) * radius
    const marginPct = Math.max(0, 100 - planContext.utilizationRate)
    const soilRatioPct =
      planContext.soilCapacityTPerM2 > 0
        ? (planContext.groundPressureTPerM2 / planContext.soilCapacityTPerM2) * 100
        : 0
    const windKmh = planContext.windSpeedMs * 3.6
    const isoRadiusM = radius + 2.0

    const isBlocked =
      planContext.utilizationRate > 100 || soilRatioPct > 100 || planContext.windSpeedMs > 9.0
    const isCriticalWarning = !isBlocked && planContext.utilizationRate > 75

    return {
      boom,
      radius,
      angleDeg,
      tipHeightM,
      momentTfM,
      marginPct,
      soilRatioPct,
      windKmh,
      isoRadiusM,
      isBlocked,
      isCriticalWarning,
    }
  }, [planContext])

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, chatSending])

  const handleSaveGeminiKey = () => {
    setStoredGeminiApiKey(geminiKey)
    setApiKeyOpen(false)
    if (geminiKey.trim()) {
      toast.success("Chave Gemini API salva! Requisições usarão Google Gemini 2.5 Flash.")
    } else {
      toast.info("Chave removida. Utilizando motor especialista integrado do servidor Kotlin.")
    }
  }

  const handleGenerateReport = async () => {
    setIsGenerating(true)
    setGeneratedReport(null)
    setShowRawReport(false)
    try {
      const res = await aiService.generateReport(planContext)
      setGeneratedReport(res.report)
      setReportProvider(res.provider)
      setReportFallbackUsed(res.fallbackUsed)
    } catch {
      toast.error("Não foi possível gerar o parecer técnico.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSendChat = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? chatInput).trim()
    if (!q || chatSending) return

    const updatedHistory: AiChatMessage[] = [...messages, { role: "user", text: q }]
    setMessages(updatedHistory)
    if (!overrideQuestion) setChatInput("")
    setChatSending(true)

    try {
      const res = await aiService.chat(q, planContext, updatedHistory.slice(-6))
      setChatProvider(res.provider)
      setMessages((prev) => [...prev, { role: "assistant", text: res.answer }])
    } catch {
      toast.error("Erro ao consultar Copiloto de Engenharia.")
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Não consegui processar sua pergunta agora. Tente novamente em instantes." },
      ])
    } finally {
      setChatSending(false)
    }
  }

  const handleParseArt = async () => {
    if (!artRawText.trim()) return
    setIsParsingArt(true)
    try {
      const res = await aiService.parseArt(artRawText)
      setArtProvider(res.provider)
      setParsedArt({
        artNumber: res.artNumber,
        customerName: res.customerName,
        address: res.address,
        loadDesc: res.loadDesc,
        loadWeightKg: res.loadWeightKg,
        operationRadiusM: res.operationRadiusM,
        boomLengthM: res.boomLengthM,
        confidence: res.confidence,
      })
    } catch {
      toast.error("Falha ao analisar texto da ART.")
    } finally {
      setIsParsingArt(false)
    }
  }

  const handleApplyArtToWorkspace = () => {
    if (!parsedArt) return
    onApplyArtData(parsedArt)
    toast.success("Parâmetros da ART aplicados diretamente ao Workspace do Plano!")
    onOpenChange(false)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Laudo copiado para a área de transferência!")
  }

  const hasGeminiKey = Boolean(geminiKey.trim())
  const revFormatted = `Rev. ${String(revision).padStart(2, "0")}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-4xl sm:max-w-4xl bg-card border-border text-card-foreground text-xs p-6 sm:p-7 rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-8">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-700 dark:text-indigo-400 shrink-0">
              <Bot className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-heading text-base sm:text-lg font-bold text-foreground flex flex-wrap items-center gap-2">
                Assistente &amp; Copiloto IA de Rigging
                <span
                  className={cn(
                    "text-[10px] font-mono px-2 py-0.5 rounded-md border",
                    hasGeminiKey
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700"
                      : "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-700"
                  )}
                >
                  {hasGeminiKey ? "GEMINI 2.5 FLASH ATIVO" : "IA NORMATIVA + GEMINI READY"}
                </span>
              </DialogTitle>
              <DialogDescription className="text-muted-foreground text-xs sm:text-[13px] font-sans mt-0.5">
                Auditoria técnica NBR 15637 / ASME B30.5, chat interativo de engenharia com Gemini e extração de ARTs.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 mt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("parecer")}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-mono transition-colors flex items-center gap-1.5 border cursor-pointer",
                activeTab === "parecer"
                  ? "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700 font-bold"
                  : "bg-muted/60 text-muted-foreground border-border hover:text-foreground"
              )}
            >
              <Sparkles className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Parecer Técnico Normativo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-mono transition-colors flex items-center gap-1.5 border cursor-pointer",
                activeTab === "chat"
                  ? "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700 font-bold"
                  : "bg-muted/60 text-muted-foreground border-border hover:text-foreground"
              )}
            >
              <MessageSquare className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Chat Engenheiro Gemini</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("art_parser")}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-mono transition-colors flex items-center gap-1.5 border cursor-pointer",
                activeTab === "art_parser"
                  ? "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700 font-bold"
                  : "bg-muted/60 text-muted-foreground border-border hover:text-foreground"
              )}
            >
              <FileText className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Extrator de ART (CREA-PR)</span>
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setApiKeyOpen((v) => !v)}
            className={cn(
              "h-8 px-3 text-[11px] font-mono rounded-xl cursor-pointer shrink-0",
              hasGeminiKey
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
            title="Configurar chave opcional Google Gemini AI Studio (AIza...)"
          >
            <KeyRound className="size-3.5 mr-1.5" />
            {hasGeminiKey ? "Gemini Key ✓" : "Configurar Gemini"}
          </Button>
        </div>

        {apiKeyOpen && (
          <div className="p-3.5 rounded-xl border border-indigo-300/60 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground font-sans">
                Chave Opcional do Google Gemini (AIza...) — salva apenas neste navegador
              </span>
              <span className="text-[11px] text-muted-foreground font-sans">
                Sem chave, o servidor Kotlin responde via motor especialista
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Cole sua Google Gemini API Key (AIzaSy...)"
                className="h-9 text-xs font-mono bg-background border-input rounded-xl flex-1"
              />
              <Button
                type="button"
                size="xs"
                onClick={handleSaveGeminiKey}
                className="h-9 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs cursor-pointer"
              >
                Salvar Chave
              </Button>
            </div>
          </div>
        )}

        {activeTab === "parecer" && (
          <div className="space-y-4 py-1">
            {!generatedReport && !isGenerating && (
              <>
                <div className="p-4 rounded-xl border border-border bg-muted/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                    <span className="text-muted-foreground font-semibold uppercase tracking-wide text-[11px]">
                      Variáveis Ativas Prontas para Auditoria ({planContext.planNumber})
                    </span>
                    <span className="font-bold text-foreground font-data">
                      Utilização: {formatPercent(utilizationRate)} · Vento: {windSpeedMs.toFixed(1)} m/s
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-foreground font-data font-semibold">
                    <div className="bg-card p-3 rounded-xl border border-border">
                      <span className="text-muted-foreground block text-[10px] font-mono uppercase mb-0.5 font-normal">
                        Solo / Patola Crítica:
                      </span>
                      {groundPressureTPerM2.toFixed(1)} / {soilCapacityTPerM2.toFixed(1)} t/m²
                    </div>
                    <div className="bg-card p-3 rounded-xl border border-border">
                      <span className="text-muted-foreground block text-[10px] font-mono uppercase mb-0.5 font-normal">
                        Lança / Raio:
                      </span>
                      {boomLengthM.toFixed(1)} m / {operationRadiusM.toFixed(1)} m
                    </div>
                    <div className="bg-card p-3 rounded-xl border border-border">
                      <span className="text-muted-foreground block text-[10px] font-mono uppercase mb-0.5 font-normal">
                        Carga Bruta Total:
                      </span>
                      {formatKg(grossWeightKg)}
                    </div>
                  </div>
                </div>

                <div className="text-center p-8 border-2 border-dashed border-border bg-muted/20 rounded-2xl space-y-3.5">
                  <FileCheck className="size-9 text-indigo-600 dark:text-indigo-400 mx-auto" />
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground font-heading text-base">
                      Nenhum parecer técnico gerado para este estudo
                    </p>
                    <p className="text-muted-foreground text-xs sm:text-[13px] max-w-lg mx-auto font-sans leading-relaxed">
                      O Copiloto lê os parâmetros reais de cinemática, solo e vento e monta um laudo executivo estruturado em cards pronto para apresentação e impressão.
                    </p>
                  </div>
                  <Button
                    onClick={handleGenerateReport}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-5 rounded-xl cursor-pointer"
                  >
                    <Sparkles className="size-4 mr-2" />
                    Gerar Parecer Técnico Executivo
                  </Button>
                </div>
              </>
            )}

            {isGenerating && (
              <div className="p-10 rounded-2xl border border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30 text-center space-y-3">
                <Loader2 className="size-7 text-indigo-600 dark:text-indigo-400 animate-spin mx-auto" />
                <div className="space-y-1 font-sans">
                  <p className="font-semibold text-indigo-900 dark:text-indigo-200 text-sm">
                    Auditando cinemática, estabilidade geotécnica e redigindo parecer executivo...
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Integração Spring Boot + Gemini 2.5 Flash sem alucinação matemática
                  </p>
                </div>
              </div>
            )}

            {generatedReport && !isGenerating && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-border bg-muted/35">
                  <div className="space-y-1 font-sans">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-sm text-foreground">
                        {planContext.planNumber} · {revFormatted}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border",
                          engineeringMetrics.isBlocked
                            ? "bg-red-500/15 text-red-700 border-red-300 dark:text-red-300 dark:border-red-700"
                            : engineeringMetrics.isCriticalWarning
                            ? "bg-amber-500/15 text-amber-800 border-amber-300 dark:text-amber-300 dark:border-amber-700"
                            : "bg-emerald-500/15 text-emerald-800 border-emerald-300 dark:text-emerald-300 dark:border-emerald-700"
                        )}
                      >
                        {engineeringMetrics.isBlocked
                          ? "FORA DO LIMITE"
                          : engineeringMetrics.isCriticalWarning
                          ? "IÇAMENTO CRÍTICO (ART)"
                          : "✓ OPERAÇÃO CONFORME"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">{planContext.customerName}</strong> · {planContext.address} · Peça:{" "}
                      <strong className="text-foreground">{planContext.loadDesc}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => setShowRawReport((v) => !v)}
                      className="h-8 px-3 border-border bg-card text-foreground hover:bg-muted rounded-xl text-xs font-sans cursor-pointer"
                    >
                      {showRawReport ? (
                        <>
                          <LayoutGrid className="size-3.5 mr-1.5" />
                          Ver em Cards
                        </>
                      ) : (
                        <>
                          <Code2 className="size-3.5 mr-1.5" />
                          Ver Texto Bruto
                        </>
                      )}
                    </Button>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => copyToClipboard(generatedReport)}
                      className="h-8 px-3 border-border bg-card text-foreground hover:bg-muted rounded-xl text-xs font-sans cursor-pointer"
                    >
                      <Copy className="size-3.5 mr-1.5" />
                      Copiar Laudo
                    </Button>
                  </div>
                </div>

                {showRawReport ? (
                  <textarea
                    readOnly
                    rows={13}
                    value={generatedReport}
                    className="w-full p-4 rounded-2xl bg-background border border-input text-foreground font-mono text-xs leading-relaxed resize-none focus:outline-none"
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-sans text-xs sm:text-[13px] leading-relaxed">
                      <div className="rounded-2xl border border-border bg-background p-4 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-heading font-bold text-foreground flex items-center gap-2">
                            <Compass className="size-4 text-sky-600 dark:text-sky-400" />
                            1. Cinemática &amp; Capacidade
                          </span>
                          <span className="text-[10px] font-mono font-semibold text-muted-foreground">ASME B30.5</span>
                        </div>
                        <ul className="space-y-1.5 text-muted-foreground">
                          <li>
                            Máquina: <strong className="text-foreground">{planContext.craneModel}</strong> (Lança{" "}
                            <strong className="text-foreground">{engineeringMetrics.boom.toFixed(2)} m</strong> × Raio{" "}
                            <strong className="text-foreground">{engineeringMetrics.radius.toFixed(2)} m</strong>)
                          </li>
                          <li>
                            Geometria: Ângulo <strong className="text-foreground">{engineeringMetrics.angleDeg.toFixed(1)}°</strong> ·
                            Ponta <strong className="text-foreground">{engineeringMetrics.tipHeightM.toFixed(2)} m</strong> ·
                            Momento <strong className="text-amber-700 dark:text-amber-400">{engineeringMetrics.momentTfM.toFixed(1)} tf·m</strong>
                          </li>
                          <li>
                            Balanço: Carga bruta <strong className="text-foreground">{formatKg(planContext.grossWeightKg)}</strong> sobre{" "}
                            <strong className="text-sky-700 dark:text-sky-400">{formatKg(planContext.capacityAtRadiusKg)}</strong> na tabela
                          </li>
                          <li>
                            Utilização:{" "}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {formatPercent(planContext.utilizationRate)}
                            </strong>{" "}
                            (margem preservada de <strong className="text-foreground">{engineeringMetrics.marginPct.toFixed(1)}%</strong>)
                          </li>
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-border bg-background p-4 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-heading font-bold text-foreground flex items-center gap-2">
                            <Activity className="size-4 text-amber-600 dark:text-amber-400" />
                            2. Solo &amp; Patolamento
                          </span>
                          <span className="text-[10px] font-mono font-semibold text-muted-foreground">CIRIA C703</span>
                        </div>
                        <ul className="space-y-1.5 text-muted-foreground">
                          <li>
                            Pressão na sapata crítica:{" "}
                            <strong className="text-foreground">{planContext.groundPressureTPerM2.toFixed(2)} t/m²</strong>
                          </li>
                          <li>
                            Capacidade admissível do terreno:{" "}
                            <strong className="text-foreground">{planContext.soilCapacityTPerM2.toFixed(2)} t/m²</strong>
                          </li>
                          <li>
                            Solicitação do solo:{" "}
                            <strong
                              className={cn(
                                engineeringMetrics.soilRatioPct > 100
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-emerald-700 dark:text-emerald-400"
                              )}
                            >
                              {engineeringMetrics.soilRatioPct.toFixed(1)}%
                            </strong>{" "}
                            ({engineeringMetrics.soilRatioPct > 100 ? "Reforçar pranchões" : "Terreno aprovado"})
                          </li>
                          <li>
                            Campo: Nivelamento &lt; 0,5° a 100% de abertura e checagem após 60s a 20 cm do solo.
                          </li>
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-border bg-background p-4 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-heading font-bold text-foreground flex items-center gap-2">
                            <Wind className="size-4 text-sky-600 dark:text-sky-400" />
                            3. Vento &amp; Isolamento
                          </span>
                          <span className="text-[10px] font-mono font-semibold text-muted-foreground">NR-18.14</span>
                        </div>
                        <ul className="space-y-1.5 text-muted-foreground">
                          <li>
                            Vento em canteiro:{" "}
                            <strong className="text-foreground">
                              {planContext.windSpeedMs.toFixed(1)} m/s ({engineeringMetrics.windKmh.toFixed(1)} km/h)
                            </strong>{" "}
                            — {planContext.windSpeedMs <= 6.5 ? "Favorável" : planContext.windSpeedMs <= 9 ? "Alerta de rajada" : "Excedido (> 9 m/s)"}
                          </li>
                          <li>
                            Isolamento perimetral:{" "}
                            <strong className="text-sky-700 dark:text-sky-400">
                              {engineeringMetrics.isoRadiusM.toFixed(2)} m
                            </strong>{" "}
                            (Raio + 2,00 m com cones ABNT NBR 15071)
                          </li>
                          <li>
                            Controle rotacional: Uso obrigatório de <strong className="text-foreground">duas cordas-guia de 16 mm</strong>, proibindo circulação sob a carga.
                          </li>
                        </ul>
                      </div>

                      <div
                        className={cn(
                          "rounded-2xl border p-4 space-y-2.5",
                          engineeringMetrics.isBlocked
                            ? "border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/30"
                            : engineeringMetrics.isCriticalWarning
                            ? "border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30"
                            : "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30"
                        )}
                      >
                        <div className="flex items-center justify-between border-b border-current/15 pb-2">
                          <span className="font-heading font-bold text-foreground flex items-center gap-2">
                            {engineeringMetrics.isBlocked ? (
                              <ShieldAlert className="size-4 text-red-600 dark:text-red-400" />
                            ) : (
                              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                            )}
                            4. Parecer Conclusivo
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase text-foreground">
                            {planContext.safetyStatus}
                          </span>
                        </div>
                        <p className="text-foreground font-medium leading-relaxed">
                          {engineeringMetrics.isBlocked
                            ? "Operação NÃO LIBERADA / BLOQUEADA até redução de raio, substituição por guindaste de maior porte ou ampliação dos pranchões."
                            : engineeringMetrics.isCriticalWarning
                            ? "Operação em REGIME CRÍTICO (75% a 100%): LIBERADA somente mediante ART assinada, isolamento integral NR-18 e ensaio estático a 20 cm."
                            : "Operação TECNICAMENTE APROVADA E LIBERADA para execução em campo sob supervisão do Rigger Nível II e Engenheiro Mecânico Responsável."}
                        </p>
                      </div>
                    </div>

                    {!reportFallbackUsed && (
                      <div className="rounded-2xl border border-indigo-300/60 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20 p-4 space-y-2">
                        <span className="text-[11px] font-mono font-bold uppercase text-indigo-700 dark:text-indigo-300 block">
                          Redação Analítica Gerada pelo Google Gemini 2.5 Flash
                        </span>
                        <div className="font-sans text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">
                          {generatedReport}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleGenerateReport}
                    className="border-border bg-card text-foreground hover:bg-muted text-xs rounded-xl cursor-pointer font-sans"
                  >
                    Regenerar Parecer
                  </Button>
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5 font-sans">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{reportProvider || "Parecer auditado e pronto para impressão"}</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "chat" && (
          <div className="space-y-3.5 py-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_CHAT_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={chatSending}
                  onClick={() => handleSendChat(prompt)}
                  className="px-3 py-1.5 rounded-xl border border-indigo-300/60 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/80 text-xs font-sans font-medium transition-colors cursor-pointer"
                >
                  ✨ {prompt}
                </button>
              ))}
            </div>

            <div className="h-[340px] overflow-y-auto rounded-2xl border border-border bg-background p-4 space-y-3.5">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex flex-col max-w-[90%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed font-sans shadow-2xs",
                    msg.role === "user"
                      ? "ml-auto bg-indigo-600 text-white"
                      : "mr-auto bg-muted/70 border border-border text-foreground"
                  )}
                >
                  <span className="text-[10px] font-mono uppercase opacity-75 mb-1.5 font-semibold">
                    {msg.role === "user" ? "Engenheiro / Avaliador" : chatProvider || "Copiloto LiftCore"}
                  </span>
                  <div className="space-y-1.5">
                    {msg.text.split("\n").map((line, lineIdx) => (
                      <p key={lineIdx} className={cn(line.trim() === "" && "h-1")}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
              {chatSending && (
                <div className="mr-auto flex items-center gap-2 rounded-2xl bg-muted/70 border border-border px-4 py-3 text-xs text-muted-foreground font-sans">
                  <Loader2 className="size-4 animate-spin text-indigo-600" />
                  <span>Analisando parâmetros físicos e normas técnicas...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendChat()
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Faça uma pergunta técnica ao Copiloto (ex.: vento, solo, cintas, momento tombador)..."
                className="h-10 text-xs sm:text-[13px] font-sans bg-background border-input rounded-xl flex-1"
              />
              <Button
                type="submit"
                disabled={!chatInput.trim() || chatSending}
                className="h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl cursor-pointer shrink-0 font-sans"
              >
                <Send className="size-3.5 mr-1.5" />
                Perguntar
              </Button>
            </form>
          </div>
        )}

        {activeTab === "art_parser" && (
          <div className="space-y-4 py-1">
            <div className="p-4 rounded-2xl border border-border bg-muted/30 space-y-3">
              <p className="text-xs sm:text-sm text-foreground font-semibold flex items-center gap-2 font-heading">
                <Upload className="size-4 text-indigo-600 dark:text-indigo-400" />
                Upload ou Leitura de ART do CREA-PR
              </p>
              <p className="text-xs text-muted-foreground font-sans">
                Cole o texto bruto da ART ou clique em &quot;Carregar Exemplo&quot; para executar o extrator inteligente via backend + Gemini.
              </p>
              <div className="flex gap-2">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    setArtRawText(
                      "CONSELHO REGIONAL DE ENGENHARIA E AGRONOMIA DO PARANÁ - CREA-PR\nART Nº 1720264496217\nContratante: Kaefer Rip Serviços Industriais Ltda - CNPJ: 03.482.910/0001-44\nEndereço: Av. Juscelino Kubitschek de Oliveira, 11800 - CIC, Curitiba/PR\nAtividade: Elaboração de Plano de Rigging para Içamento de Chiller Carrier 30XW Condensação a Água (3.450 kg), raio 5,0m, lança 15,0m com guindaste Palfinger MD 45.007."
                    )
                  }}
                  className="border-border bg-card text-foreground hover:bg-muted text-xs rounded-xl cursor-pointer font-sans"
                >
                  Carregar Exemplo (Kaefer Rip nº 1720264496217)
                </Button>
              </div>
              <textarea
                rows={4}
                value={artRawText}
                onChange={(e) => setArtRawText(e.target.value)}
                placeholder="Cole aqui o texto da ART emitida pelo CREA..."
                className="w-full p-3 rounded-xl bg-background border border-input text-xs sm:text-[13px] text-foreground font-sans leading-relaxed resize-none"
              />
              <Button
                size="sm"
                disabled={!artRawText || isParsingArt}
                onClick={handleParseArt}
                className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl cursor-pointer font-sans"
              >
                {isParsingArt ? (
                  <>
                    <Loader2 className="size-4 mr-1.5 animate-spin" />
                    Processando Documento com IA...
                  </>
                ) : (
                  <>
                    <Bot className="size-4 mr-1.5" />
                    Extrair e Analisar Campos da ART
                  </>
                )}
              </Button>
            </div>

            {parsedArt && (
              <div className="p-4 rounded-2xl border border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-300/60 dark:border-emerald-800/60 pb-2">
                  <span className="font-semibold text-emerald-900 dark:text-emerald-300 text-xs sm:text-sm flex items-center gap-1.5 font-heading">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    Dados Extraídos ({artProvider || "IA Normativa"})
                  </span>
                  <span className="text-[11px] font-mono font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 dark:text-emerald-300 dark:bg-emerald-950 dark:border-emerald-700 px-2.5 py-0.5 rounded-md">
                    Confiança: {parsedArt.confidence}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs text-foreground font-sans">
                  <div>
                    <span className="text-muted-foreground text-[10px] block font-semibold uppercase">Nº DA ART:</span>
                    <strong className="text-foreground font-data">{parsedArt.artNumber}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] block font-semibold uppercase">CLIENTE:</span>
                    <strong className="text-foreground">{parsedArt.customerName}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground text-[10px] block font-semibold uppercase">LOCAL DA OPERAÇÃO:</span>
                    <strong className="text-foreground">{parsedArt.address}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] block font-semibold uppercase">EQUIPAMENTO:</span>
                    <strong className="text-foreground">{parsedArt.loadDesc}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] block font-semibold uppercase">PESO DECLARADO:</span>
                    <strong className="text-amber-700 dark:text-amber-400 font-data">{formatKg(parsedArt.loadWeightKg)}</strong>
                  </div>
                </div>

                <Button
                  onClick={handleApplyArtToWorkspace}
                  className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer font-sans"
                >
                  <CheckCircle2 className="size-4 mr-1.5" />
                  Confirmar e Aplicar ao Plano de Rigging
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
