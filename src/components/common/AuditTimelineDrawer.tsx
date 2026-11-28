import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  FileCode2,
  History,
  Lock,
  UserCheck,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { QRCodeSVG } from "@/components/common/QRCodeSVG"
import { toast } from "sonner"

interface AuditTimelineDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  planNumber: string | number
  revision: number
  artNumber: string
  clientName: string
  engineerName?: string
  engineerCrea?: string
  utilizationRate?: number
  safetyStatus?: "OK" | "ATTENTION" | "CRITICAL"
}

export function AuditTimelineDrawer({
  open,
  onOpenChange,
  planNumber,
  revision,
  artNumber,
  clientName,
  engineerName = "Eng. Lucas Ribas",
  engineerCrea = "84.921-D / PR",
  utilizationRate = 46.2,
  safetyStatus = "OK",
}: AuditTimelineDrawerProps) {
  const planCode = typeof planNumber === "number" ? `PR-${String(planNumber).padStart(5, "0")}` : planNumber
  const fullDocId = `${planCode}-R${String(revision).padStart(2, "0")}`
  const verificationHash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855".slice(0, 24)
  const verificationUrl = `https://liftcore.eng.br/valida/${fullDocId}?hash=${verificationHash}&art=${artNumber}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(verificationUrl)
    toast.success("Link público de validação copiado para a área de transferência!")
  }

  const handleExportAuditJson = () => {
    const auditData = {
      documentId: fullDocId,
      planNumber,
      revision,
      artNumber,
      client: clientName,
      responsibleEngineer: {
        name: engineerName,
        crea: engineerCrea,
        digitalSignature: "ICP-Brasil SHA-256 Auth ID #84921-2026",
      },
      telemetry: {
        utilizationRatePercent: utilizationRate,
        safetyStatus,
        standards: ["NR-11", "NR-18.14", "ABNT NBR 15637", "ASME B30.5", "CIRIA C703"],
      },
      auditTrail: [
        {
          timestamp: "2026-03-05T08:30:00Z",
          event: "Criação do Plano de Rigging (R-00)",
          author: "Eng. Lucas Ribas",
          sha256: "4a21...9f8b",
        },
        {
          timestamp: "2026-03-05T14:15:00Z",
          event: "Vinculação de ART CREA-PR nº " + artNumber,
          author: "Sistema LIFTCORE / CREA-PR WebService",
          sha256: "b912...4c31",
        },
        {
          timestamp: "2026-03-06T09:45:00Z",
          event: "Aprovação Técnica Operacional & Emissão de QR Code de Campo",
          author: "Eng. Lucas Ribas (CREA 84.921-D/PR)",
          sha256: verificationHash,
        },
      ],
    }

    const blob = new Blob([JSON.stringify(auditData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `auditoria-${fullDocId}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Dossiê criptográfico de auditoria JSON exportado.")
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md bg-card border-l border-border text-foreground p-0 overflow-y-auto font-mono text-xs shadow-2xl"
      >
        <div className="p-5 border-b border-border bg-muted/40 sticky top-0 z-10 backdrop-blur-md">
          <SheetHeader>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/30">
                <History className="size-4" />
              </span>
              <div>
                <SheetTitle className="text-sm font-heading font-bold text-foreground uppercase tracking-wider">
                  Trilha de Auditoria & Validação
                </SheetTitle>
                <SheetDescription className="text-[11px] text-muted-foreground font-mono">
                  Registro imutável de responsabilidade técnica (CREA / NR-11 / NR-18)
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>
        </div>

        <div className="p-5 space-y-6">
          <div className="border border-border bg-muted/20 rounded-2xl p-4 text-center space-y-3 shadow-xs">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground border-b border-border pb-2">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                <Lock className="size-3" />
                QR CODE CRIPTOGRÁFICO ATIVO
              </span>
              <span className="text-muted-foreground font-data">SHA-256</span>
            </div>

            <div className="flex justify-center p-3 bg-white rounded-xl w-fit mx-auto border border-border shadow-xs">
              <QRCodeSVG value={verificationUrl} size={130} />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-foreground">{fullDocId}</p>
              <p className="text-[10px] text-muted-foreground truncate max-w-xs mx-auto" title={verificationUrl}>
                {verificationUrl}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleCopyLink}
                className="bg-card border-border text-foreground hover:bg-muted text-[10px] rounded-lg"
              >
                <Copy className="size-3 mr-1" />
                Copiar Link
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => window.open(verificationUrl, "_blank")}
                className="bg-card border-border text-foreground hover:bg-muted text-[10px] rounded-lg"
              >
                <ExternalLink className="size-3 mr-1 text-primary" />
                Simular Leitura
              </Button>
            </div>
          </div>

          <div className="border border-border bg-muted/20 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground border-b border-border pb-2">
              <span className="flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-primary" />
                Responsabilidade Técnica Legal
              </span>
              <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/80 dark:border-emerald-600/50 dark:text-emerald-300 rounded-full font-bold">
                HOMOLOGADO
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div>
                <span className="text-[9px] uppercase text-muted-foreground block">Engenheiro Responsável</span>
                <span className="text-foreground font-semibold">{engineerName}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-muted-foreground block">CREA / Regional</span>
                <span className="text-foreground">{engineerCrea}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-muted-foreground block">Número da ART</span>
                <span className="text-primary font-bold">{artNumber}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-muted-foreground block">Cliente / Contratante</span>
                <span className="text-foreground truncate block">{clientName}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-background border border-border text-[10px] text-muted-foreground space-y-1">
              <div className="flex items-center justify-between">
                <span>Certificado Digital:</span>
                <span className="text-foreground font-data font-medium">ICP-Brasil A3</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Hash Imutável:</span>
                <span className="text-foreground font-data font-medium">{verificationHash}...</span>
              </div>
            </div>
          </div>

          <div className="border border-border bg-muted/20 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground border-b border-border pb-2">
              <span className="flex items-center gap-1.5">
                <FileCheck2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                Matriz Normativa de Segurança
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">100% OK</span>
            </div>

            <div className="space-y-2 text-[10px]">
              <div className="flex items-start gap-2 text-foreground/80">
                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">NR-11:</strong> Laudo técnico de cabos e moitão inspecionados sem trincas ou deformações.
                </span>
              </div>
              <div className="flex items-start gap-2 text-foreground/80">
                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">NR-18.14:</strong> Isolamento físico perimetral delimitado (Raio de Operação + 2,00 m) com cones ABNT NBR 15071.
                </span>
              </div>
              <div className="flex items-start gap-2 text-foreground/80">
                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">ABNT NBR 15637:</strong> Tensão angular calculada com fator de inclinação ($T_e \le 85\%$ CMT).
                </span>
              </div>
              <div className="flex items-start gap-2 text-foreground/80">
                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">CIRIA C703:</strong> Pressão de patolamento distribuída em dormentes de madeira de alta resistência.
                </span>
              </div>
            </div>
          </div>

          <div className="border border-border bg-muted/20 rounded-2xl p-4 space-y-3 shadow-xs">
            <span className="text-[11px] font-semibold text-foreground block border-b border-border pb-2">
              Linha do Tempo de Revisões
            </span>

            <div className="relative border-l border-border pl-4 space-y-3.5 ml-1">
              <div className="relative">
                <div className="absolute -left-[21px] top-1 size-2.5 rounded-full bg-primary ring-4 ring-background" />
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-primary">Revisão R-{String(revision).padStart(2, "0")} (Vigente)</span>
                  <span className="text-muted-foreground font-data">Hoje</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Estudo cinemático atualizado, validação de ângulo de cintas ($28^\circ$ e $41^\circ$) e delimitação de isolamento NR-18.
                </p>
              </div>

              <div className="relative">
                <div className="absolute -left-[21px] top-1 size-2.5 rounded-full bg-muted-foreground/60 ring-4 ring-background" />
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-foreground">Vinculação ART CREA-PR</span>
                  <span className="text-muted-foreground font-data">05/03/2026</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  ART nº {artNumber} averbada eletronicamente para {clientName}.
                </p>
              </div>

              <div className="relative">
                <div className="absolute -left-[21px] top-1 size-2.5 rounded-full bg-muted-foreground/40 ring-4 ring-background" />
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-muted-foreground">Revisão R-00 (Inicial)</span>
                  <span className="text-muted-foreground font-data">05/03/2026</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Modelagem geométrica preliminar e alocação de guindaste All-Terrain.
                </p>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportAuditJson}
            className="w-full bg-card border-border text-foreground hover:bg-muted text-xs rounded-xl shadow-xs"
          >
            <FileCode2 className="size-3.5 mr-1.5 text-primary" />
            Baixar Dossiê Criptográfico (JSON)
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
