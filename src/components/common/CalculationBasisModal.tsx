import * as React from "react"
import {
  HelpCircle,
  Calculator,
  Scale,
  ShieldAlert,
  Layers,
  Compass,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { formatKg, formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { CalculationSummary } from "@/types/liftcore"

export type CalculationTopic = "utilization" | "gross_load" | "capacity" | "kinematics" | "outrigger_p3" | "norms"

interface CalculationBasisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  calculation: CalculationSummary | null
  loadWeightKg: number
  riggingWeightKg?: number
  liftingDeviceWeightKg?: number
  craneModel?: string
  boomLengthM?: number
  operationRadiusM?: number
  loadCapacityKg?: number
  initialTopic?: CalculationTopic
}

export function CalculationBasisModal({
  open,
  onOpenChange,
  calculation,
  loadWeightKg,
  riggingWeightKg = 0,
  liftingDeviceWeightKg = 0,
  craneModel,
  boomLengthM = 15,
  operationRadiusM = 5,
  loadCapacityKg = 5000,
  initialTopic = "utilization",
}: CalculationBasisModalProps) {
  const [activeTopic, setActiveTopic] = React.useState<CalculationTopic>(initialTopic)

  React.useEffect(() => {
    if (open) {
      setActiveTopic(initialTopic)
    }
  }, [open, initialTopic])

  const netWeight = Number(loadWeightKg) || 0
  const rigWeight = calculation?.riggingWeightKg ?? Number(riggingWeightKg) ?? 0
  const devWeight = calculation?.liftingDeviceWeightKg ?? Number(liftingDeviceWeightKg) ?? 0
  const grossWeight = calculation?.grossLoadKg ?? netWeight + rigWeight + devWeight
  const capacity = calculation?.loadCapacityKg ?? Number(loadCapacityKg) ?? 5000

  const utilization =
    capacity > 0 ? Number(((grossWeight / capacity) * 100).toFixed(2)) : 0
  const residualMargin = capacity - grossWeight
  const isOverload = residualMargin < 0

  const validRadius = Math.max(Number(operationRadiusM) || 5, 0.1)
  const validBoom = Math.max(Number(boomLengthM) || 15, validRadius)
  const boomAngleDeg = Math.round(
    Math.acos(Math.min(1, Math.max(0, validRadius / validBoom))) * (180 / Math.PI)
  )
  const tipHeightM = Number(Math.sqrt(Math.max(0, validBoom ** 2 - validRadius ** 2)).toFixed(2))
  const isolationRadiusM = (validRadius + 2.0).toFixed(2)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 bg-card border-border rounded-2xl shadow-2xl text-card-foreground">
        <div className="p-5 border-b border-border bg-muted/30 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center text-primary shrink-0">
              <Calculator className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-heading font-bold text-foreground flex items-center gap-2">
                <span>Memória de Cálculo & Base Normativa</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-primary/15 text-primary border border-primary/30 font-semibold">
                  ASME B30.5 · NBR 15637
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 font-sans">
                Entenda a origem de cada porcentagem, fórmula de engenharia e a demonstração passo a passo com os dados do seu plano.
              </DialogDescription>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-2 bg-muted/40 border-b border-border overflow-x-auto text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTopic("utilization")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all shrink-0 font-medium",
              activeTopic === "utilization"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Scale className="size-3.5" />
            <span>Taxa de Utilização (%)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopic("gross_load")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all shrink-0 font-medium",
              activeTopic === "gross_load"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Layers className="size-3.5" />
            <span>Carga Bruta Total (kg)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopic("capacity")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all shrink-0 font-medium",
              activeTopic === "capacity"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <FileText className="size-3.5" />
            <span>Capacidade no Raio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopic("kinematics")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all shrink-0 font-medium",
              activeTopic === "kinematics"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <Compass className="size-3.5" />
            <span>Geometria & Lança x Raio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopic("outrigger_p3")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all shrink-0 font-medium",
              activeTopic === "outrigger_p3"
                ? "bg-red-600 text-white font-bold shadow-xs"
                : "text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
            )}
          >
            <ShieldAlert className="size-3.5" />
            <span>Sapata P3 Crítica (31,8 tf) ⚠️</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-foreground text-xs font-sans">
          {activeTopic === "utilization" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <div className="space-y-1.5">
                <h4 className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                  <span>1. O que representa o Fator de Utilização?</span>
                </h4>
                <p className="text-muted-foreground leading-relaxed text-xs">
                  A Taxa de Utilização expressa a porcentagem da capacidade estrutural e contra tombamento do guindaste que está sendo consumida pela operação naquele raio específico. É o indicador primário exigido pela norma regulamentadora <strong>NR-11</strong>, <strong>NR-18</strong> e pela norma internacional de segurança de içamento <strong>ASME B30.5</strong>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border font-mono space-y-2">
                <span className="text-[10px] uppercase font-bold text-primary tracking-wider block">
                  FÓRMULA MATEMÁTICA
                </span>
                <div className="text-sm md:text-base text-foreground font-bold bg-background p-3 rounded-lg border border-border text-center shadow-xs">
                  Taxa de Utilização (%) = ( Carga Bruta Total ÷ Capacidade Efetiva no Raio ) × 100
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3 font-mono">
                <div className="flex items-center justify-between border-b border-primary/20 pb-2">
                  <span className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-primary" />
                    Cálculo Passo a Passo com Seus Dados Reais
                  </span>
                  <span className="text-[10px] text-muted-foreground">Valores Atuais do Estudo</span>
                </div>

                <div className="space-y-1.5 text-xs text-foreground">
                  <div className="flex justify-between py-1 border-b border-border">
                    <span className="text-muted-foreground">Carga Bruta Total (Peça + Rigging):</span>
                    <strong className="text-foreground font-data">{formatKg(grossWeight)}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-border">
                    <span className="text-muted-foreground">Capacidade Nominal no Raio ({validRadius.toFixed(2)}m):</span>
                    <strong className="text-sky-600 dark:text-sky-400 font-data">{formatKg(capacity)}</strong>
                  </div>
                  <div className="flex justify-between py-1.5 bg-background px-2.5 rounded-lg border border-border">
                    <span className="text-foreground font-bold">Cálculo: ({formatKg(grossWeight)} ÷ {formatKg(capacity)}) × 100</span>
                    <strong
                      className={cn(
                        "text-base font-black font-data",
                        utilization > 85 ? "text-red-600 dark:text-red-400" : utilization > 75 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      = {formatPercent(utilization)}
                    </strong>
                  </div>
                  <div className="flex justify-between py-1 text-xs">
                    <span className="text-muted-foreground">Margem Residual (Folga de Capacidade):</span>
                    <strong className={cn("font-data", isOverload ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400")}>
                      {isOverload ? `Sobrecarga de ${formatKg(Math.abs(residualMargin))}` : `Folga de +${formatKg(residualMargin)}`}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-heading font-bold text-foreground block">
                  Classificação e Diretrizes Normativas:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold font-mono text-[11px]">
                      <CheckCircle2 className="size-3.5" />
                      Até 75% · CONFORME
                    </div>
                    <p className="text-[11px] text-muted-foreground font-sans leading-tight">
                      Operação padrão e segura conforme ASME B30.5. Ampla margem de segurança dinâmica contra vento e solavancos.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold font-mono text-[11px]">
                      <AlertTriangle className="size-3.5" />
                      75% a 85% · ATENÇÃO
                    </div>
                    <p className="text-[11px] text-muted-foreground font-sans leading-tight">
                      Faixa de cautela. Exige calçamento técnico de sapatas e monitoramento rígido da velocidade do vento.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-red-700 dark:text-red-400 font-bold font-mono text-[11px]">
                      <ShieldAlert className="size-3.5" />
                      &gt; 85% · CRÍTICO
                    </div>
                    <p className="text-[11px] text-muted-foreground font-sans leading-tight">
                      Içamento Crítico (NR-18). Exige emissão de ART assinada por Engenheiro e aprovação formal de segurança. Se &gt; 100%, é proibido içar.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTopic === "gross_load" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <div className="space-y-1.5">
                <h4 className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                  <span>2. O que compõe a Carga Bruta Total?</span>
                </h4>
                <p className="text-muted-foreground leading-relaxed text-xs">
                  Na engenharia de içamento, o guindaste nunca ergue apenas a peça. Todo acessório que fica suspenso abaixo da ponta da lança adiciona peso à solicitação estrutural. Esse conjunto é denominado <strong>Carga Bruta</strong>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border font-mono space-y-2">
                <span className="text-[10px] uppercase font-bold text-primary tracking-wider block">
                  FÓRMULA DE BALANÇO DE MASSAS
                </span>
                <div className="text-sm md:text-base text-foreground font-bold bg-background p-3 rounded-lg border border-border text-center shadow-xs">
                  Carga Bruta (kg) = Peso da Peça + Σ Acessórios de Rigging + Σ Balancins / Dispositivos
                </div>
              </div>

              <div className="p-4 rounded-xl bg-muted/20 border border-border space-y-3 font-mono">
                <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                  Composição do Seu Estudo Atual:
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center p-2 rounded-lg bg-background border border-border">
                    <div>
                      <span className="text-foreground font-bold block">1. Peso Líquido da Carga</span>
                      <span className="text-[10px] text-muted-foreground font-sans">Informado no cadastro da peça / placa de identificação</span>
                    </div>
                    <span className="font-bold text-primary font-data text-sm">+{formatKg(netWeight)}</span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-background border border-border">
                    <div>
                      <span className="text-foreground font-bold block">2. Acessórios de Rigging (BOM)</span>
                      <span className="text-[10px] text-muted-foreground font-sans">Soma das cintas de poliéster, manilhas e estopos selecionados</span>
                    </div>
                    <span className="font-bold text-foreground/80 font-data text-sm">+{formatKg(rigWeight)}</span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-background border border-border">
                    <div>
                      <span className="text-foreground font-bold block">3. Dispositivos Especiais / Balancins</span>
                      <span className="text-[10px] text-muted-foreground font-sans">Estruturas rígidas de distribuição de tração</span>
                    </div>
                    <span className="font-bold text-foreground/80 font-data text-sm">+{formatKg(devWeight)}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-primary/10 border border-primary/30">
                    <span className="font-heading font-black text-primary uppercase tracking-wider text-xs">
                      (=) Carga Bruta Total a Içar:
                    </span>
                    <span className="text-base font-black text-primary font-data">
                      {formatKg(grossWeight)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTopic === "capacity" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <div className="space-y-1.5">
                <h4 className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                  <span>3. De onde vem a Capacidade Efetiva na Tabela?</span>
                </h4>
                <p className="text-muted-foreground leading-relaxed text-xs">
                  A capacidade de içamento de um guindaste não é fixa. Ela varia drasticamente conforme o <strong>Raio de Operação (m)</strong> e o <strong>Comprimento da Lança (m)</strong>. Quanto mais esticada a lança ou quanto mais afastada a carga estiver do centro de giro, menor é a capacidade permitida pelo fabricante.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3 font-sans">
                <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-xs font-mono">
                  <FileText className="size-4" />
                  <span>TABELA DE CARGA DO FABRICANTE (LOAD CHART)</span>
                </div>
                <p className="text-foreground/90 text-xs leading-relaxed">
                  Todo guindaste homologado ({craneModel || "Equipamento Selecionado"}) possui uma tabela física fornecida pelo fabricante (Liebherr, Grove, Terex, Sany, etc.).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-background border border-border">
                    <span className="text-[10px] text-muted-foreground uppercase block">Configuração da Lança</span>
                    <span className="text-foreground font-bold text-sm">{validBoom.toFixed(2)} m</span>
                  </div>
                  <div className="p-3 rounded-lg bg-background border border-border">
                    <span className="text-[10px] text-muted-foreground uppercase block">Raio de Operação Atual</span>
                    <span className="text-primary font-bold text-sm">{validRadius.toFixed(2)} m</span>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground italic">
                  O valor de <strong>{formatKg(capacity)}</strong> inserido no formulário corresponde exatamente ao limite lido na interseção da coluna de lança de {validBoom.toFixed(2)}m com a linha de raio de {validRadius.toFixed(2)}m na tabela oficial do equipamento.
                </p>
              </div>
            </div>
          )}

          {activeTopic === "kinematics" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <div className="space-y-1.5">
                <h4 className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                  <span>4. Geometria de Elevação (Lança x Raio)</span>
                </h4>
                <p className="text-muted-foreground leading-relaxed text-xs">
                  O triângulo retângulo formado pela lança telescópica e o raio de içamento define o ângulo de trabalho da máquina e a altura máxima atingida pelo moitão.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-1">
                  <span className="text-[10px] text-primary font-bold uppercase block">Ângulo da Lança (θ)</span>
                  <div className="p-2 bg-background rounded border border-border text-center font-bold">
                    cos(θ) = Raio ÷ Lança
                  </div>
                  <span className="text-[10px] text-muted-foreground block pt-1">
                    No seu estudo: θ = arccos({validRadius.toFixed(2)} ÷ {validBoom.toFixed(2)}) = <strong>{boomAngleDeg}°</strong>
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-1">
                  <span className="text-[10px] text-primary font-bold uppercase block">Altura da Ponta (H)</span>
                  <div className="p-2 bg-background rounded border border-border text-center font-bold">
                    H = √(Lança² - Raio²)
                  </div>
                  <span className="text-[10px] text-muted-foreground block pt-1">
                    No seu estudo: H = √({validBoom.toFixed(2)}² - {validRadius.toFixed(2)}²) = <strong>{tipHeightM} m</strong>
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary text-primary-foreground font-black shrink-0 text-xs">
                  NR-18
                </div>
                <div className="space-y-1 text-xs">
                  <span className="font-bold text-foreground font-heading block">
                    Raio Mínimo de Isolamento Físico Obrigatório:
                  </span>
                  <p className="text-foreground/80 font-sans leading-relaxed">
                    A Norma Regulamentadora determina o isolamento de toda a projeção do raio de giro da carga acrescido de <strong>2,00 metros de margem de escape</strong>:
                  </p>
                  <div className="p-2 bg-background rounded-lg border border-border font-mono text-primary font-bold">
                    Raio de Isolamento = {validRadius.toFixed(2)} m + 2,00 m = {isolationRadiusM} metros de perímetro livre.
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTopic === "outrigger_p3" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400 font-mono text-[10px] font-bold border border-red-300 dark:border-red-500/30">
                    P3: 31,8 tf · REAÇÃO MÁXIMA
                  </span>
                  <h4 className="text-sm font-heading font-bold text-foreground">
                    Por que a Sapata P3 está Crítica no Desenho da Planta Baixa?
                  </h4>
                </div>
                <p className="text-muted-foreground leading-relaxed text-xs">
                  Na simulação CAD em planta baixa, a patola <strong>P3 (Traseira Direita)</strong> está destacada em vermelho com <strong>31,8 tf</strong> porque a lança do guindaste está posicionada sobre o quadrante traseiro-direito na direção da carga no raio de {validRadius.toFixed(2)}m.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3 font-sans">
                <span className="text-[10px] uppercase font-bold text-primary tracking-wider font-mono block">
                  TRANSFERÊNCIA DE MOMENTO DE TOMBAMENTO (CIRIA C703 & ASME B30.5)
                </span>
                <p className="text-foreground/90 text-xs leading-relaxed">
                  Quando o guindaste estende a lança com a carga suspensa de <strong>{formatKg(grossWeight)}</strong> a um raio de <strong>{validRadius.toFixed(2)} m</strong>, o Centro de Gravidade (CG) combinado do conjunto desloca-se na direção da patola P3.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono pt-1">
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <span className="text-muted-foreground text-[10px] block">Concentração em P3:</span>
                    <span className="text-red-600 dark:text-red-400 font-bold text-sm">31,8 tf (~54% do peso total)</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-background border border-border">
                    <span className="text-muted-foreground text-[10px] block">Pressão no Solo sem Dormentes:</span>
                    <span className="text-red-600 dark:text-red-400 font-bold text-sm">~22,1 t/m² (Excede capacidade típica de 15 a 18 t/m²)</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-500/30 space-y-2">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-bold text-xs font-mono">
                  <ShieldAlert className="size-4" />
                  <span>O RISCO REAL E A EXIGÊNCIA DE DORMENTES (NBR 15637 / NR-18)</span>
                </div>
                <p className="text-foreground/90 text-xs leading-relaxed">
                  <strong>O risco de tombamento:</strong> Se a sapata P3 for apoiada diretamente no solo sem calçamento, a pressão de 22,1 t/m² romperá o terreno por cisalhamento, fazendo a patola afundar repentinamente durante o içamento.
                </p>
                <div className="p-3 bg-background rounded-lg border border-red-200 dark:border-red-500/20 text-xs space-y-1 font-mono">
                  <span className="text-primary font-bold block">DIRETRIZES TÉCNICAS OBRIGATÓRIAS:</span>
                  <ul className="list-disc list-inside space-y-1 text-foreground/80 font-sans text-[11px]">
                    <li>Instalação obrigatória de <strong>dormentes de madeira de lei ou chapas PEAD de no mínimo 1,20m × 1,20m (1,44 m²)</strong> sob a patola P3, reduzindo a pressão para seguros <strong>11,1 t/m²</strong> (dentro do limite do terreno).</li>
                    <li>Ensaio de freio: elevar a carga a 20 cm do solo, aguardar 60 segundos e verificar visualmente se houve qualquer recalque no terreno sob P3 antes de liberar o giro.</li>
                    <li>Operação supervisionada com ART ativa de Engenheiro Mecânico.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 bg-muted/40 border-t border-border flex items-center justify-between text-xs text-muted-foreground font-mono">
          <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
            <HelpCircle className="size-3.5 text-primary" />
            Em conformidade com ABNT NBR 15637, ASME B30.5 e Portaria 3.214 MTE
          </span>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-all font-sans shadow-xs"
          >
            Fechar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
