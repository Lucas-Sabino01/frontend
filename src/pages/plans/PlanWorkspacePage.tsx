import * as React from "react"
import { useNavigate, useParams } from "react-router"
import {
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Construction,
  Copy,
  Eye,
  FileCheck,
  FileText,
  FileUp,
  HelpCircle,
  History,
  Layers,
  MapPin,
  Pencil,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Wind,
  Zap,
} from "lucide-react"
import { planService } from "@/services/planService"
import { attachmentService } from "@/services/attachmentService"
import {
  craneService,
  customerService,
  liftingDeviceService,
  riggingItemService,
  truckService,
} from "@/services/catalogService"
import { previewCalculation } from "@/lib/calculation"
import { formatBytes, formatKg, formatPlanNumber, maskCnpj, todayISO } from "@/lib/format"
import { ATTACHMENT_TYPE_META, validateAttachmentFile } from "@/lib/domain"
import {
  craneSchema,
  customerSchema,
  planStep1Schema,
  planStep2Schema,
  quickTruckSchema,
} from "@/lib/validation"
import { useValidationStore } from "@/store/validationStore"
import { FieldError } from "@/components/common/FieldError"
import { CalculationPanel } from "@/components/common/CalculationPanel"
import { DeleteConfirmationDialog } from "@/components/common/DeleteConfirmationDialog"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/common/DatePicker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { usePermission } from "@/store/authStore"
import type {
  Attachment,
  AttachmentType,
  CalculationSummary,
  Crane,
  Customer,
  LiftingDevice,
  PlanStatus,
  RiggingItem,
  RiggingPlanDetail,
  Truck,
} from "@/types/liftcore"
import { toast } from "sonner"
import { EngineeringTitleBlock } from "@/components/common/EngineeringTitleBlock"
import { RiggingCanvas2D, type CADRiggingSummary } from "@/components/common/RiggingCanvas2D"
import { RiggingItemsTable } from "@/components/common/RiggingItemsTable"
import { OutriggerPressurePanel } from "@/components/common/OutriggerPressurePanel"
import { PrintEngineeringSheet } from "@/components/common/PrintEngineeringSheet"
import { WindTelemetryCard } from "@/components/common/WindTelemetryCard"
import type { CalculationTopic } from "@/components/common/CalculationBasisModal"
import { calculateOutriggerPhysics, type SlewingQuadrant } from "@/lib/outrigger"
import { interpolateCraneCapacity } from "@/lib/loadCharts"
import { useWorkspaceHeaderStore } from "@/store/workspaceHeaderStore"
import { cn } from "@/lib/utils"

const CraneComparatorDialog = React.lazy(() =>
  import("@/components/common/CraneComparatorDialog").then((m) => ({ default: m.CraneComparatorDialog }))
)
const EngineeringAICopilotDialog = React.lazy(() =>
  import("@/components/common/EngineeringAICopilotDialog").then((m) => ({ default: m.EngineeringAICopilotDialog }))
)
const AuditTimelineDrawer = React.lazy(() =>
  import("@/components/common/AuditTimelineDrawer").then((m) => ({ default: m.AuditTimelineDrawer }))
)
const CalculationBasisModal = React.lazy(() =>
  import("@/components/common/CalculationBasisModal").then((m) => ({ default: m.CalculationBasisModal }))
)

const DRAFT_STORAGE_KEY = "liftcore_new_plan_draft_v1"

const ATTACHMENT_SPECS: Record<
  AttachmentType,
  {
    badge: string
    badgeClass: string
    badgeText: string
    title: string
    description: string
    requirement: string
    recommendedExtensions: string
  }
> = {
  ART: {
    badge: "ART CREA-PR",
    badgeClass: "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-400/20 dark:border-amber-500/50 dark:text-amber-300",
    badgeText: "OBRIGATÓRIO PARA IÇAMENTO CRÍTICO",
    title: "Anotação de Responsabilidade Técnica (ART)",
    description:
      "Documento oficial do CREA assinado digitalmente pelo Engenheiro Responsável. Comprova a habilitação técnica e conformidade legal perante as normas regulamentadoras NR-11 e NR-18.",
    requirement: "Averbada e com código de autenticidade eletrônica",
    recommendedExtensions: "PDF, PNG ou JPG (máx. 30 MB)",
  },
  TECHNICAL_REPORT: {
    badge: "LAUDO TÉCNICO",
    badgeClass: "bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-400/20 dark:border-emerald-500/50 dark:text-emerald-300",
    badgeText: "CONFORMIDADE MECÂNICA",
    title: "Laudo de Inspeção Mecânica e Ensaios Não-Destrutivos (END)",
    description:
      "Certificado de ensaio de partículas magnéticas/líquido penetrante no gancho e moitão, medição de desgaste de cabos de aço e teste de carga em balancins conforme ABNT NBR 13541-1.",
    requirement: "Válido por 12 meses com assinatura de perito",
    recommendedExtensions: "PDF",
  },
  CREA: {
    badge: "REGISTRO CREA",
    badgeClass: "bg-sky-100 border-sky-300 text-sky-900 dark:bg-sky-400/20 dark:border-sky-500/50 dark:text-sky-300",
    badgeText: "HABILITAÇÃO PROFISSIONAL",
    title: "Certidão de Acervo Técnico (CAT) / Registro Profissional",
    description:
      "Comprovação de registro ativo da empresa executora e Certidão de Acervo Técnico (CAT) dos engenheiros mecânicos e supervisores de rigging.",
    requirement: "Registro ativo na jurisdição da obra (CREA)",
    recommendedExtensions: "PDF",
  },
  DRAWING: {
    badge: "DESENHO CAD",
    badgeClass: "bg-indigo-100 border-indigo-300 text-indigo-900 dark:bg-indigo-400/20 dark:border-indigo-500/50 dark:text-indigo-300",
    badgeText: "GEOMETRIA DA CARGA",
    title: "Prancha CAD / Modelagem SolidWorks / Croqui Tridimensional",
    description:
      "Desenho executivo da amarração da peça, centros de gravidade tridimensionais (CG), olhais soldados e distribuição física das patolas no canteiro.",
    requirement: "Com cotas dimensionais e especificações de olhais",
    recommendedExtensions: "DWG, DXF, PDF ou PNG",
  },
  PHOTO: {
    badge: "FOTOS DE CAMPO",
    badgeClass: "bg-purple-100 border-purple-300 text-purple-900 dark:bg-purple-400/20 dark:border-purple-500/50 dark:text-purple-300",
    badgeText: "EVIDÊNCIA DE CAMPO",
    title: "Registro Fotográfico de Canteiro e Patolamento",
    description:
      "Evidências fotográficas da carga real no canteiro, dormentes de madeira sob as sapatas, declividade do terreno e ausência de redes elétricas de média/alta tensão.",
    requirement: "Registradas na data da operação ou vistoria prévia",
    recommendedExtensions: "JPG, JPEG, PNG ou WEBP",
  },
  OTHER: {
    badge: "DOCUMENTO COMPLEMENTAR",
    badgeClass: "bg-muted border-border text-foreground",
    badgeText: "ANEXO INFORMATIVO",
    title: "Documentação Técnica Complementar",
    description:
      "Ordem de serviço (OS), permissão de trabalho de risco (APR/PT), checklist diário de SMS, catálogos técnicos do equipamento ou memorando de alinhamento.",
    requirement: "Anexo informativo para a equipe de operação",
    recommendedExtensions: "PDF, PNG, JPG, WEBP, DWG, DXF",
  },
}

export function PlanWorkspacePage() {
  const { id } = useParams()
  const isNew = !id || id === "novo"
  const navigate = useNavigate()

  const canEdit = usePermission("plan:update")
  const canDelete = usePermission("plan:delete")
  const canAttach = usePermission("attachment:write")

  const [customers, setCustomers] = React.useState<Customer[]>([])
  const [cranes, setCranes] = React.useState<Crane[]>([])
  const [trucks, setTrucks] = React.useState<Truck[]>([])
  const [riggingCatalog, setRiggingCatalog] = React.useState<RiggingItem[]>([])
  const [liftingDeviceCatalog, setLiftingDeviceCatalog] = React.useState<LiftingDevice[]>([])

  const [planNumber, setPlanNumber] = React.useState<number | undefined>(undefined)
  const [revision, setRevision] = React.useState(0)
  const [status, setStatus] = React.useState<PlanStatus>("DRAFT")
  const [planDate, setPlanDate] = React.useState(todayISO())
  const [address, setAddress] = React.useState("")
  const [customerId, setCustomerId] = React.useState<number | "">("")

  type WorkspaceTab = "load" | "crane" | "rigging" | "safety_docs" | "all"
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>("load")
  const [titleBlockOpen, setTitleBlockOpen] = React.useState(false)

  const [quickCustOpen, setQuickCustOpen] = React.useState(false)
  const [quickCustName, setQuickCustName] = React.useState("")
  const [quickCustCnpj, setQuickCustCnpj] = React.useState("")
  const [quickCustSaving, setQuickCustSaving] = React.useState(false)

  const [quickCraneOpen, setQuickCraneOpen] = React.useState(false)
  const [quickCraneModel, setQuickCraneModel] = React.useState("")
  const [quickCraneCapKg, setQuickCraneCapKg] = React.useState<number | "">(45000)
  const [quickCraneSaving, setQuickCraneSaving] = React.useState(false)

  const [quickTruckOpen, setQuickTruckOpen] = React.useState(false)
  const [quickTruckModel, setQuickTruckModel] = React.useState("")
  const [quickTruckPlate, setQuickTruckPlate] = React.useState("")
  const [quickTruckChassis, setQuickTruckChassis] = React.useState("")
  const [quickTruckYear, setQuickTruckYear] = React.useState<number | "">(new Date().getFullYear())
  const [quickTruckSaving, setQuickTruckSaving] = React.useState(false)

  const [loadDesc, setLoadDesc] = React.useState("")
  const [lengthM, setLengthM] = React.useState(isNew ? "" : "4.70")
  const [widthM, setWidthM] = React.useState(isNew ? "" : "1.95")
  const [heightM, setHeightM] = React.useState(isNew ? "" : "2.30")
  const [loadWeightKg, setLoadWeightKg] = React.useState<number>(isNew ? 0 : 3450)

  const [craneId, setCraneId] = React.useState<number | "">("")
  const [truckId, setTruckId] = React.useState<number | "">("")
  const [boomLengthM, setBoomLengthM] = React.useState(isNew ? "" : "15.00")
  const [operationRadiusM, setOperationRadiusM] = React.useState(isNew ? "" : "5.00")
  const [loadCapacityKg, setLoadCapacityKg] = React.useState<number>(isNew ? 0 : 5000)

  const [selectedRigging, setSelectedRigging] = React.useState<Array<{ itemId: number; quantity: number }>>([])
  const [selectedDevices, setSelectedDevices] = React.useState<Array<{ deviceId: number; quantity: number }>>([])

  const [attachments, setAttachments] = React.useState<Attachment[]>([])
  const [uploadType, setUploadType] = React.useState<AttachmentType>("ART")
  const [uploading, setUploading] = React.useState(false)
  const fetchedPreviewIdsRef = React.useRef<Set<number>>(new Set())

  React.useEffect(() => {
    fetchedPreviewIdsRef.current.clear()
  }, [id])

  React.useEffect(() => {
    if (isNew || !id) return
    const planIdNum = Number(id)
    if (!planIdNum) return

    const pendingImages = attachments.filter((att) => {
      const isImage =
        att.contentType?.startsWith("image/") ||
        att.type === "PHOTO" ||
        /\.(png|jpe?g|webp|gif)$/i.test(att.filename)
      return isImage && !att.previewUrl && !fetchedPreviewIdsRef.current.has(att.id)
    })

    if (pendingImages.length === 0) return

    let cancelled = false
    pendingImages.forEach((att) => fetchedPreviewIdsRef.current.add(att.id))

    Promise.all(
      pendingImages.map(async (att) => ({
        attId: att.id,
        url: await attachmentService.getPreviewUrl(planIdNum, att.id, att.contentType),
      }))
    ).then((results) => {
      if (cancelled) return
      const map = new Map<number, string>()
      for (const r of results) {
        if (r.url) map.set(r.attId, r.url)
      }
      if (map.size > 0) {
        setAttachments((prev) =>
          prev.map((item) => (map.has(item.id) ? { ...item, previewUrl: map.get(item.id) } : item))
        )
      }
    })

    return () => {
      cancelled = true
    }
  }, [attachments, id, isNew])

  const [windSpeedMs, setWindSpeedMs] = React.useState<number>(4.0)
  const [comparatorOpen, setComparatorOpen] = React.useState<boolean>(false)
  const [fleetMatrixOpen, setFleetMatrixOpen] = React.useState<boolean>(true)

  const [aiCopilotOpen, setAiCopilotOpen] = React.useState<boolean>(false)
  const [auditDrawerOpen, setAuditDrawerOpen] = React.useState<boolean>(false)
  const [artNumber, setArtNumber] = React.useState<string>(isNew ? "" : "1720264496217")

  const [calculationBasisOpen, setCalculationBasisOpen] = React.useState<boolean>(false)
  const [calculationBasisTopic, setCalculationBasisTopic] = React.useState<CalculationTopic>("utilization")

  const [soilId, setSoilId] = React.useState<string>("compacted_gravel")
  const [matId, setMatId] = React.useState<string>("timber_12")
  const [quadrant, setQuadrant] = React.useState<SlewingQuadrant>("right")

  const [obstacleEnabled, setObstacleEnabled] = React.useState<boolean>(false)
  const [obstacleDistanceM, setObstacleDistanceM] = React.useState<number>(3.5)
  const [obstacleHeightM, setObstacleHeightM] = React.useState<number>(4.5)

  const [autoSyncChart, setAutoSyncChart] = React.useState<boolean>(true)
  const [draftHydrated, setDraftHydrated] = React.useState<boolean>(false)

  const [cgOffsetPct, setCgOffsetPct] = React.useState<number>(50)
  const [homologDialogOpen, setHomologDialogOpen] = React.useState<boolean>(false)
  const [engineerApproverName, setEngineerApproverName] = React.useState<string>("Eng. Lucas Silva")
  const [clientApproverName, setClientApproverName] = React.useState<string>("")
  const [approvalTimestamp, setApprovalTimestamp] = React.useState<string>("")

  React.useEffect(() => {
    const handleShortcuts = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === "1") {
        e.preventDefault()
        setActiveTab("load")
      } else if (e.key === "2") {
        e.preventDefault()
        setActiveTab("crane")
      } else if (e.key === "3") {
        e.preventDefault()
        setActiveTab("rigging")
      } else if (e.key === "4") {
        e.preventDefault()
        setActiveTab("safety_docs")
      } else if (e.key === "5") {
        e.preventDefault()
        setActiveTab((prev) => (prev === "all" ? "load" : "all"))
      }
    }
    window.addEventListener("keydown", handleShortcuts)
    return () => window.removeEventListener("keydown", handleShortcuts)
  }, [])

  const titleInputRef = React.useRef<HTMLInputElement>(null)
  const setGlobalPlanTitle = useWorkspaceHeaderStore((s) => s.setPlanTitle)
  const focusTrigger = useWorkspaceHeaderStore((s) => s.focusTrigger)

  React.useEffect(() => {
    setGlobalPlanTitle(loadDesc)
    return () => setGlobalPlanTitle("")
  }, [loadDesc, setGlobalPlanTitle])

  React.useEffect(() => {
    if (focusTrigger > 0) {
      titleInputRef.current?.focus()
      titleInputRef.current?.select()
    }
  }, [focusTrigger])

  const step1Errors = useValidationStore((s) => s.errors.planStep1)
  const step2Errors = useValidationStore((s) => s.errors.planStep2)
  const quickCustErrors = useValidationStore((s) => s.errors.quickCustomer)
  const quickCraneErrors = useValidationStore((s) => s.errors.quickCrane)
  const quickTruckErrors = useValidationStore((s) => s.errors.quickTruck)
  const validateForm = useValidationStore((s) => s.validate)
  const clearFieldError = useValidationStore((s) => s.clearField)
  const clearScopeErrors = useValidationStore((s) => s.clearScope)

  React.useEffect(() => {
    clearScopeErrors("planStep1")
    clearScopeErrors("planStep2")
    clearScopeErrors("quickCustomer")
    clearScopeErrors("quickCrane")
    clearScopeErrors("quickTruck")
  }, [id, isNew, clearScopeErrors])

  const runStep1Validation = () =>
    validateForm("planStep1", planStep1Schema, {
      planNumber,
      customerId,
      loadDesc,
      loadWeightKg: Number(loadWeightKg) || 0,
      lengthM,
      widthM,
      heightM,
      planDate,
    })

  const runStep2Validation = () =>
    validateForm("planStep2", planStep2Schema, {
      craneId,
      boomLengthM,
      operationRadiusM,
      loadCapacityKg: Number(loadCapacityKg) || 0,
    })

  const handleAdvanceFromStep1 = () => {
    const res = runStep1Validation()
    if (!res.success) {
      toast.error(res.firstError || "Preencha os campos obrigatórios da Etapa 1 antes de avançar.")
      return
    }
    setActiveTab("crane")
  }

  const handleAdvanceFromStep2 = () => {
    const res = runStep2Validation()
    if (!res.success) {
      toast.error(res.firstError || "Verifique os dados do guindaste, raio e capacidade antes de avançar.")
      return
    }
    setActiveTab("rigging")
  }

  const handleOpenBasis = (topic: CalculationTopic = "utilization") => {
    setCalculationBasisTopic(topic)
    setCalculationBasisOpen(true)
  }

  const loadVolumeM3 = React.useMemo(() => {
    const l = Number(lengthM) || 0
    const w = Number(widthM) || 0
    const h = Number(heightM) || 0
    return l * w * h
  }, [lengthM, widthM, heightM])

  const loadDensityKgM3 = React.useMemo(() => {
    if (loadVolumeM3 <= 0 || !loadWeightKg) return 0
    return Math.round(Number(loadWeightKg) / loadVolumeM3)
  }, [loadVolumeM3, loadWeightKg])

  const handleQuickCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    const check = validateForm("quickCustomer", customerSchema, {
      name: quickCustName,
      cnpj: quickCustCnpj || undefined,
    })
    if (!check.success || !check.data) {
      toast.error(check.firstError || "Verifique os dados do cliente.")
      return
    }
    setQuickCustSaving(true)
    try {
      const created = await customerService.create({
        name: check.data.name,
        cnpj: check.data.cnpj || undefined,
      })
      setCustomers((prev) => [...prev, created])
      setCustomerId(created.id)
      clearFieldError("planStep1", "customerId")
      clearScopeErrors("quickCustomer")
      setQuickCustOpen(false)
      setQuickCustName("")
      setQuickCustCnpj("")
      toast.success(`Cliente ${created.name} cadastrado e selecionado!`)
    } catch {
      toast.error("Erro ao cadastrar cliente.")
    } finally {
      setQuickCustSaving(false)
    }
  }

  const handleQuickCreateCrane = async (e: React.FormEvent) => {
    e.preventDefault()
    const check = validateForm("quickCrane", craneSchema, {
      model: quickCraneModel,
      nominalCapacityKg: quickCraneCapKg === "" ? Number.NaN : Number(quickCraneCapKg),
    })
    if (!check.success || !check.data) {
      toast.error(check.firstError || "Informe o modelo e uma capacidade nominal válida.")
      return
    }
    setQuickCraneSaving(true)
    try {
      const created = await craneService.create({
        model: check.data.model,
        nominalCapacityKg: check.data.nominalCapacityKg,
      })
      setCranes((prev) => [...prev, created])
      setCraneId(created.id)
      clearFieldError("planStep2", "craneId")
      clearScopeErrors("quickCrane")
      setQuickCraneOpen(false)
      setQuickCraneModel("")
      setQuickCraneCapKg(45000)
      toast.success(`Guindaste ${created.model} cadastrado e selecionado!`)
    } catch {
      toast.error("Erro ao cadastrar guindaste.")
    } finally {
      setQuickCraneSaving(false)
    }
  }

  const handleQuickCreateTruck = async (e: React.FormEvent) => {
    e.preventDefault()
    const check = validateForm("quickTruck", quickTruckSchema, {
      model: quickTruckModel,
      plate: quickTruckPlate,
      chassis: quickTruckChassis || undefined,
      manufactureYear: quickTruckYear === "" ? Number.NaN : Number(quickTruckYear),
    })
    if (!check.success || !check.data) {
      toast.error(check.firstError || "Verifique os dados do caminhão de apoio.")
      return
    }
    setQuickTruckSaving(true)
    try {
      const created = await truckService.create({
        model: check.data.model,
        plate: check.data.plate,
        chassis: check.data.chassis || "CHASSI-INDEFINIDO",
        manufactureYear: check.data.manufactureYear,
      })
      setTrucks((prev) => [...prev, created])
      setTruckId(created.id)
      clearScopeErrors("quickTruck")
      setQuickTruckOpen(false)
      setQuickTruckModel("")
      setQuickTruckPlate("")
      setQuickTruckChassis("")
      toast.success(`Caminhão ${created.model} cadastrado e selecionado!`)
    } catch {
      toast.error("Erro ao cadastrar caminhão.")
    } finally {
      setQuickTruckSaving(false)
    }
  }

  const handleApplyArtData = (data: {
    artNumber?: string
    customerName?: string
    address?: string
    loadDesc?: string
    loadWeightKg?: number
    operationRadiusM?: number
    boomLengthM?: number
  }) => {
    if (data.artNumber) setArtNumber(data.artNumber)
    if (data.loadWeightKg) setLoadWeightKg(data.loadWeightKg)
    if (data.address) setAddress(data.address)
    if (data.loadDesc) setLoadDesc(data.loadDesc)
    if (data.operationRadiusM) setOperationRadiusM(String(data.operationRadiusM))
    if (data.boomLengthM) setBoomLengthM(String(data.boomLengthM))
    if (data.customerName) {
      const match = customers.find((c) =>
        c.name.toLowerCase().includes(data.customerName!.toLowerCase())
      )
      if (match) setCustomerId(match.id)
    }
  }

  const [loading, setLoading] = React.useState(!isNew)
  const [saving, setSaving] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [officialCalculation, setOfficialCalculation] = React.useState<CalculationSummary | null>(null)

  React.useEffect(() => {
    async function init() {
      try {
        const [cList, crList, trList, rgList, ldList] = await Promise.all([
          customerService.list(),
          craneService.list(),
          truckService.list(),
          riggingItemService.list(),
          liftingDeviceService.list(),
        ])
        setCustomers(cList)
        setCranes(crList)
        setTrucks(trList)
        setRiggingCatalog(rgList)
        setLiftingDeviceCatalog(ldList)

        if (isNew) {
          const templateRaw = sessionStorage.getItem("liftcore_clone_template")
          if (templateRaw) {
            try {
              const tmpl = JSON.parse(templateRaw)
              setCustomerId(tmpl.customerId)
              setAddress(tmpl.address)
              setLoadDesc(tmpl.loadDesc)
              setLengthM(tmpl.lengthM)
              setWidthM(tmpl.widthM)
              setHeightM(tmpl.heightM)
              setLoadWeightKg(tmpl.loadWeightKg)
              setCraneId(tmpl.craneId)
              setTruckId(tmpl.truckId)
              setBoomLengthM(tmpl.boomLengthM)
              setOperationRadiusM(tmpl.operationRadiusM)
              setLoadCapacityKg(tmpl.loadCapacityKg)
              setSelectedRigging(tmpl.selectedRigging || [])
              setSelectedDevices(tmpl.selectedDevices || [])
              sessionStorage.removeItem("liftcore_clone_template")
              toast.info("Parâmetros do plano clonados aplicados no formulário.")
            } catch {
            }
          } else {
            const savedDraftRaw = localStorage.getItem(DRAFT_STORAGE_KEY)
            if (savedDraftRaw) {
              try {
                const draft = JSON.parse(savedDraftRaw)
                setPlanNumber(draft.planNumber ?? undefined)
                setCustomerId(draft.customerId ?? "")
                setAddress(draft.address ?? "")
                setPlanDate(draft.planDate || todayISO())
                setLoadDesc(draft.loadDesc ?? "")
                setLengthM(draft.lengthM ?? "")
                setWidthM(draft.widthM ?? "")
                setHeightM(draft.heightM ?? "")
                setLoadWeightKg(Number(draft.loadWeightKg) || 0)
                setCraneId(draft.craneId ?? "")
                setTruckId(draft.truckId ?? "")
                setBoomLengthM(draft.boomLengthM ?? "")
                setOperationRadiusM(draft.operationRadiusM ?? "")
                setLoadCapacityKg(Number(draft.loadCapacityKg) || 0)
                setSelectedRigging(draft.selectedRigging || [])
                setSelectedDevices(draft.selectedDevices || [])
                setSoilId(draft.soilId || "compacted_gravel")
                setMatId(draft.matId || "timber_12")
                setQuadrant(draft.quadrant || "right")
                setWindSpeedMs(Number(draft.windSpeedMs) || 4.0)
                setObstacleEnabled(Boolean(draft.obstacleEnabled))
                setObstacleDistanceM(Number(draft.obstacleDistanceM) || 3.5)
                setObstacleHeightM(Number(draft.obstacleHeightM) || 4.5)
              } catch {
                localStorage.removeItem(DRAFT_STORAGE_KEY)
              }
            } else {
              setCustomerId("")
              setCraneId("")
              setTruckId("")
              setSelectedRigging([])
              setSelectedDevices([])
              setLoadDesc("")
              setAddress("")
              setLengthM("")
              setWidthM("")
              setHeightM("")
              setLoadWeightKg(0)
              setBoomLengthM("")
              setOperationRadiusM("")
              setLoadCapacityKg(0)
              setArtNumber("")
              setRevision(0)
              setStatus("DRAFT")
              setPlanDate(todayISO())
              setOfficialCalculation(null)
              setAttachments([])
            }
          }
          setDraftHydrated(true)
        } else {
          setAutoSyncChart(false)
          const plan = await planService.getById(Number(id))
          populatePlan(plan)
          const attList = await attachmentService.list(Number(id)).catch(() => [])
          setAttachments(attList)
        }
      } catch {
        toast.error("Erro ao carregar dados do workspace.")
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [id, isNew])

  const handleNewRevision = () => {
    if (isNew) return
    const nextRev = revision + 1
    setRevision(nextRev)
    setStatus("DRAFT")
    setPlanDate(todayISO())
    toast.success(
      `Nova revisão R-${String(nextRev).padStart(2, "0")} iniciada como rascunho. Ajuste os parâmetros e clique em Salvar Plano.`
    )
  }

  const handleClonePlan = () => {
    const cloneData = {
      customerId,
      address,
      loadDesc: `${loadDesc} (Cópia)`,
      lengthM,
      widthM,
      heightM,
      loadWeightKg,
      craneId,
      truckId,
      boomLengthM,
      operationRadiusM,
      loadCapacityKg,
      selectedRigging,
      selectedDevices,
    }
    sessionStorage.setItem("liftcore_clone_template", JSON.stringify(cloneData))
    navigate("/planos/novo")
  }

  const handleSelectCraneFromComparator = (newCraneId: number, estimatedCapacityKg: number) => {
    setCraneId(newCraneId)
    setLoadCapacityKg(estimatedCapacityKg)
    clearFieldError("planStep2", "craneId")
    clearFieldError("planStep2", "loadCapacityKg")
    const selected = cranes.find((c) => c.id === newCraneId)
    toast.success(`Guindaste ${selected?.model || ""} aplicado ao plano de rigging.`)
  }

  const populatePlan = (plan: RiggingPlanDetail) => {
    setPlanNumber(plan.number)
    setRevision(plan.revision)
    setStatus(plan.status)
    setPlanDate(plan.planDate)
    setAddress(plan.address)
    setCustomerId(plan.customer.id)

    setLoadDesc(plan.load.description)
    setLengthM((plan.load.lengthCm / 100).toFixed(2))
    setWidthM((plan.load.widthCm / 100).toFixed(2))
    setHeightM((plan.load.heightCm / 100).toFixed(2))
    setLoadWeightKg(plan.load.weightKg)

    setCraneId(plan.craneConfiguration.crane.id)
    setTruckId(plan.craneConfiguration.truck?.id || "")
    setBoomLengthM((plan.craneConfiguration.boomLengthCm / 100).toFixed(2))
    setOperationRadiusM((plan.craneConfiguration.operationRadiusCm / 100).toFixed(2))
    setLoadCapacityKg(plan.craneConfiguration.loadCapacityKg)

    setSelectedRigging(
      plan.riggingItems.map((ri: any) => ({
        itemId: ri.item?.id || ri.riggingItem?.id || ri.itemId,
        quantity: ri.quantity,
      }))
    )
    setSelectedDevices(
      plan.liftingDevices.map((ld: any) => ({
        deviceId: ld.device?.id || ld.liftingDevice?.id || ld.deviceId,
        quantity: ld.quantity,
      }))
    )
    setOfficialCalculation(plan.calculation || (plan as any).calculationSummary)
  }

  const calculationPreview = React.useMemo(() => {
    const riggingWeights = selectedRigging.map((sr) => {
      const item = riggingCatalog.find((r) => r.id === sr.itemId)
      return { unitWeightKg: item?.unitWeightKg ?? item?.weightKg ?? 0, quantity: sr.quantity }
    })
    const deviceWeights = selectedDevices.map((sd) => {
      const dev = liftingDeviceCatalog.find((d) => d.id === sd.deviceId)
      return { unitWeightKg: dev?.unitWeightKg ?? dev?.weightKg ?? 0, quantity: sd.quantity }
    })

    return previewCalculation({
      loadWeightKg: Number(loadWeightKg) || 0,
      loadCapacityKg: Number(loadCapacityKg) || 0,
      riggingItems: riggingWeights,
      liftingDevices: deviceWeights,
    })
  }, [selectedRigging, selectedDevices, loadWeightKg, loadCapacityKg, riggingCatalog, liftingDeviceCatalog])

  const selectedCraneObj = React.useMemo(
    () => cranes.find((c) => c.id === craneId),
    [cranes, craneId]
  )

  const interpolatedChart = React.useMemo(() => {
    if (!selectedCraneObj) return null
    return interpolateCraneCapacity({
      nominalCapacityKg: selectedCraneObj.nominalCapacityKg,
      boomLengthM: Number(boomLengthM) || 15,
      operationRadiusM: Number(operationRadiusM) || 5,
      craneModel: selectedCraneObj.model,
    })
  }, [selectedCraneObj, boomLengthM, operationRadiusM])

  React.useEffect(() => {
    if (!autoSyncChart || !interpolatedChart) return
    if (Number(boomLengthM) > 0 && Number(operationRadiusM) > 0) {
      setLoadCapacityKg(interpolatedChart.capacityKg)
      clearFieldError("planStep2", "loadCapacityKg")
    }
  }, [autoSyncChart, interpolatedChart, boomLengthM, operationRadiusM, clearFieldError])

  const liveGrossLoadKg =
    (officialCalculation || calculationPreview)?.grossLoadKg || Number(loadWeightKg) || 0

  const outriggerPhysics = React.useMemo(
    () =>
      calculateOutriggerPhysics({
        grossLoadKg: liveGrossLoadKg,
        operationRadiusM: Number(operationRadiusM) || 5,
        craneCapacityKg: selectedCraneObj?.nominalCapacityKg || 45000,
        soilId,
        matId,
        quadrant,
      }),
    [liveGrossLoadKg, operationRadiusM, selectedCraneObj, soilId, matId, quadrant]
  )

  const cadRiggingSummary = React.useMemo<CADRiggingSummary>(() => {
    const grossT = Math.max(0.5, liveGrossLoadKg / 1000)
    const firstRig = selectedRigging[0]
      ? {
          ...selectedRigging[0],
          item: riggingCatalog.find((r) => r.id === selectedRigging[0].itemId),
        }
      : null
    const secondRig = selectedRigging[1]
      ? {
          ...selectedRigging[1],
          item: riggingCatalog.find((r) => r.id === selectedRigging[1].itemId),
        }
      : firstRig
    const firstDev = selectedDevices[0]
      ? liftingDeviceCatalog.find((d) => d.id === selectedDevices[0].deviceId)
      : null

    const cgAsymmetryFactor = Math.max(cgOffsetPct, 100 - cgOffsetPct) / 50
    const topLegs = Math.max(2, secondRig?.quantity || 2)
    const topCmtT = ((secondRig?.item?.capacityKg || 5000) / 1000)
    const topTeT = ((grossT / topLegs) / Math.cos((41 * Math.PI) / 180)) * cgAsymmetryFactor

    const botLegs = Math.max(2, firstRig?.quantity || 4)
    const botCmtT = ((firstRig?.item?.capacityKg || 5000) / 1000)
    const botTeT = ((grossT / botLegs) / Math.cos((28 * Math.PI) / 180)) * cgAsymmetryFactor

    const maxUtilPct = Math.max((topTeT / topCmtT) * 100, (botTeT / botCmtT) * 100)

    return {
      topLabel: secondRig?.item
        ? `${topLegs}x ${secondRig.item.description.toUpperCase()}`
        : `${topLegs}x CINTAS SUP. TUBULARES`,
      topSub: `CMT ${topCmtT.toFixed(1)}t · 41° · Te = ${topTeT.toFixed(2)}t`,
      beamLabel: firstDev
        ? `${firstDev.description.toUpperCase()} · CMT ${formatKg(firstDev.capacityKg || 15000)}`
        : "BALANCIM MODULAR 5,00 m · CMT 15.000 kg",
      bottomLabel: firstRig?.item
        ? `${botLegs}x ${firstRig.item.description.toUpperCase()}`
        : `${botLegs}x CINTAS INF. TUBULARES`,
      bottomSub: `CMT ${botCmtT.toFixed(1)}t · 28° · Te = ${botTeT.toFixed(2)}t`,
      maxUtilPct: liveGrossLoadKg > 0 ? maxUtilPct : 0,
      approved: maxUtilPct <= 85,
    }
  }, [liveGrossLoadKg, selectedRigging, selectedDevices, riggingCatalog, liftingDeviceCatalog, cgOffsetPct])

  const handleSuggestIdealCrane = () => {
    if (cranes.length === 0) {
      toast.warning("Nenhum guindaste cadastrado no catálogo para comparação.")
      return
    }
    const targetBoom = Number(boomLengthM) > 0 ? Number(boomLengthM) : 15
    const targetRadius = Number(operationRadiusM) > 0 ? Number(operationRadiusM) : 5
    const targetLoadKg = liveGrossLoadKg > 0 ? liveGrossLoadKg : 3500

    const evaluated = cranes
      .map((crane) => {
        const res = interpolateCraneCapacity({
          nominalCapacityKg: crane.nominalCapacityKg,
          boomLengthM: targetBoom,
          operationRadiusM: targetRadius,
          craneModel: crane.model,
        })
        const utilPct = res.capacityKg > 0 ? (targetLoadKg / res.capacityKg) * 100 : 999
        return { crane, res, utilPct }
      })
      .sort((a, b) => a.crane.nominalCapacityKg - b.crane.nominalCapacityKg)

    const best =
      evaluated.find((item) => item.utilPct <= 78) ||
      evaluated[evaluated.length - 1]

    setCraneId(best.crane.id)
    if (!Number(boomLengthM)) setBoomLengthM(targetBoom.toFixed(2))
    if (!Number(operationRadiusM)) setOperationRadiusM(targetRadius.toFixed(2))
    setLoadCapacityKg(best.res.capacityKg)
    clearFieldError("planStep2", "craneId")
    clearFieldError("planStep2", "boomLengthM")
    clearFieldError("planStep2", "operationRadiusM")
    clearFieldError("planStep2", "loadCapacityKg")

    toast.success(
      `Guindaste Ideal: ${best.crane.model} (Utilização de ${best.utilPct.toFixed(1)}% p/ ${formatKg(targetLoadKg)} no raio de ${targetRadius.toFixed(1)}m)`
    )
  }

  const handleApplyQuickTemplate = (preset: "chiller" | "motor" | "trafo") => {
    const pickCust = (idx: number) => customers[Math.min(idx, Math.max(0, customers.length - 1))]?.id ?? ""
    const pickCrane = (keyword: string, fallbackIdx: number) =>
      cranes.find((c) => c.model.toLowerCase().includes(keyword)) ||
      cranes[Math.min(fallbackIdx, Math.max(0, cranes.length - 1))]

    const defaultItem = riggingCatalog[0]
    const defaultItem2 = riggingCatalog[1] || riggingCatalog[0]
    const defaultDev = liftingDeviceCatalog[0]

    if (preset === "chiller") {
      const crane = pickCrane("palfinger", 0)
      setCustomerId(pickCust(0))
      setAddress("WEG II — Parque Fabril Jaraguá do Sul / SC — Galpão 04")
      setLoadDesc("Chiller Carrier 30XW Condensação a Água")
      setLengthM("4.70")
      setWidthM("1.95")
      setHeightM("2.30")
      setLoadWeightKg(3450)
      setCgOffsetPct(55)
      if (crane) setCraneId(crane.id)
      if (trucks[0]) setTruckId(trucks[0].id)
      setBoomLengthM("15.00")
      setOperationRadiusM("5.00")
      if (crane) {
        setLoadCapacityKg(
          interpolateCraneCapacity({
            nominalCapacityKg: crane.nominalCapacityKg,
            boomLengthM: 15,
            operationRadiusM: 5,
            craneModel: crane.model,
          }).capacityKg
        )
      }
      if (defaultItem2) setSelectedRigging([{ itemId: defaultItem2.id, quantity: 2 }])
      if (defaultDev) setSelectedDevices([{ deviceId: defaultDev.id, quantity: 1 }])
      toast.success("Template Chiller Carrier 3,45 t carregado!")
    } else if (preset === "motor") {
      const crane = pickCrane("madal", 1)
      setCustomerId(pickCust(2))
      setAddress("REPAR — Unidade de Coqueamento U-2100 / Araucária PR")
      setLoadDesc("Motor Elétrico WEG W22 Magnet 315M/L")
      setLengthM("1.80")
      setWidthM("1.10")
      setHeightM("1.25")
      setLoadWeightKg(4200)
      setCgOffsetPct(50)
      if (crane) setCraneId(crane.id)
      if (trucks[1] || trucks[0]) setTruckId((trucks[1] || trucks[0]).id)
      setBoomLengthM("12.50")
      setOperationRadiusM("9.00")
      if (crane) {
        setLoadCapacityKg(
          interpolateCraneCapacity({
            nominalCapacityKg: crane.nominalCapacityKg,
            boomLengthM: 12.5,
            operationRadiusM: 9,
            craneModel: crane.model,
          }).capacityKg
        )
      }
      if (defaultItem) setSelectedRigging([{ itemId: defaultItem.id, quantity: 4 }])
      if (defaultDev) setSelectedDevices([{ deviceId: defaultDev.id, quantity: 1 }])
      toast.success("Template Motor WEG W22 4,20 t carregado!")
    } else {
      const crane = pickCrane("liebherr", 2)
      setCustomerId(pickCust(1))
      setAddress("WEG Transformadores — Bloco B / Blumenau SC")
      setLoadDesc("Transformador de Força WEG 15 MVA — 138kV")
      setLengthM("4.20")
      setWidthM("2.60")
      setHeightM("3.40")
      setLoadWeightKg(18500)
      setCgOffsetPct(58)
      if (crane) setCraneId(crane.id)
      if (trucks[2] || trucks[0]) setTruckId((trucks[2] || trucks[0]).id)
      setBoomLengthM("22.00")
      setOperationRadiusM("8.00")
      if (crane) {
        setLoadCapacityKg(
          interpolateCraneCapacity({
            nominalCapacityKg: crane.nominalCapacityKg,
            boomLengthM: 22,
            operationRadiusM: 8,
            craneModel: crane.model,
          }).capacityKg
        )
      }
      if (defaultItem2) setSelectedRigging([{ itemId: defaultItem2.id, quantity: 4 }])
      if (liftingDeviceCatalog[1] || defaultDev) {
        setSelectedDevices([{ deviceId: (liftingDeviceCatalog[1] || defaultDev)!.id, quantity: 1 }])
      }
      toast.success("Template Transformador WEG 18,5 t carregado!")
    }

    clearScopeErrors("planStep1")
    clearScopeErrors("planStep2")
  }

  const handleConfirmHomologation = async (e: React.FormEvent) => {
    e.preventDefault()
    const stamp = new Date().toLocaleString("pt-BR")
    setApprovalTimestamp(stamp)
    setStatus("ACTIVE")
    setHomologDialogOpen(false)
    if (customerId && loadDesc.trim() && loadWeightKg > 0 && craneId && Number(boomLengthM) > 0 && Number(operationRadiusM) > 0 && loadCapacityKg > 0) {
      await handleSave("ACTIVE")
    } else {
      toast.success(`Termo de homologação registrado para ${clientApproverName || "Cliente Contratante"}! Complete as etapas para salvar no banco.`)
    }
  }

  React.useEffect(() => {
    if (!isNew || !draftHydrated) return
    const draftPayload = {
      planNumber,
      customerId,
      address,
      planDate,
      loadDesc,
      lengthM,
      widthM,
      heightM,
      loadWeightKg,
      craneId,
      truckId,
      boomLengthM,
      operationRadiusM,
      loadCapacityKg,
      selectedRigging,
      selectedDevices,
      soilId,
      matId,
      quadrant,
      windSpeedMs,
      obstacleEnabled,
      obstacleDistanceM,
      obstacleHeightM,
    }
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload))
  }, [
    isNew,
    draftHydrated,
    planNumber,
    customerId,
    address,
    planDate,
    loadDesc,
    lengthM,
    widthM,
    heightM,
    loadWeightKg,
    craneId,
    truckId,
    boomLengthM,
    operationRadiusM,
    loadCapacityKg,
    selectedRigging,
    selectedDevices,
    soilId,
    matId,
    quadrant,
    windSpeedMs,
    obstacleEnabled,
    obstacleDistanceM,
    obstacleHeightM,
  ])

  const hasDraftData = Boolean(
    isNew && (loadDesc || customerId || loadWeightKg > 0 || craneId || address)
  )

  const handleClearDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
    setPlanNumber(undefined)
    setCustomerId("")
    setAddress("")
    setPlanDate(todayISO())
    setLoadDesc("")
    setLengthM("")
    setWidthM("")
    setHeightM("")
    setLoadWeightKg(0)
    setCraneId("")
    setTruckId("")
    setBoomLengthM("")
    setOperationRadiusM("")
    setLoadCapacityKg(0)
    setSelectedRigging([])
    setSelectedDevices([])
    setObstacleEnabled(false)
    clearScopeErrors("planStep1")
    clearScopeErrors("planStep2")
    toast.info("Rascunho limpo. Pronto para iniciar um novo estudo.")
  }

  const handleSave = async (overrideStatusOrEvent?: PlanStatus | React.SyntheticEvent) => {
    let overrideStatus: PlanStatus | undefined
    if (typeof overrideStatusOrEvent === "string") {
      overrideStatus = overrideStatusOrEvent
    } else if (overrideStatusOrEvent && "preventDefault" in overrideStatusOrEvent) {
      overrideStatusOrEvent.preventDefault()
    }

    const s1 = runStep1Validation()
    if (!s1.success) {
      if (activeTab !== "all") setActiveTab("load")
      toast.error(s1.firstError || "Corrija os campos destacados na Etapa 1 (Obra & Carga).")
      return
    }

    const s2 = runStep2Validation()
    if (!s2.success) {
      if (activeTab !== "all") setActiveTab("crane")
      toast.error(s2.firstError || "Corrija os campos destacados na Etapa 2 (Guindaste & CAD).")
      return
    }

    const targetStatus = overrideStatus || status
    if (overrideStatus) {
      setStatus(overrideStatus)
    }

    setSaving(true)
    try {
      const lengthCm = Math.round((Number(lengthM) || 0) * 100)
      const widthCm = Math.round((Number(widthM) || 0) * 100)
      const heightCm = Math.round((Number(heightM) || 0) * 100)
      const boomLengthCm = Math.round((Number(boomLengthM) || 0) * 100)
      const operationRadiusCm = Math.round((Number(operationRadiusM) || 0) * 100)

      const payload = {
        number: planNumber,
        revision,
        status: targetStatus,
        planDate,
        address,
        customerId: Number(customerId),
        load: {
          description: loadDesc,
          lengthCm,
          widthCm,
          heightCm,
          weightKg: Number(loadWeightKg),
        },
        craneConfiguration: {
          craneId: Number(craneId),
          truckId: truckId ? Number(truckId) : (trucks.length > 0 ? Number(trucks[0].id) : 1),
          boomLengthCm,
          operationRadiusCm,
          loadCapacityKg: Number(loadCapacityKg),
        },
        riggingItems: selectedRigging.map((sr) => ({
          itemId: sr.itemId,
          riggingItemId: sr.itemId,
          quantity: sr.quantity,
        })),
        liftingDevices: selectedDevices.map((sd) => ({
          deviceId: sd.deviceId,
          liftingDeviceId: sd.deviceId,
          quantity: sd.quantity,
        })),
      }

      if (isNew) {
        const created = await planService.create(payload)
        localStorage.removeItem(DRAFT_STORAGE_KEY)
        toast.success(`Plano ${formatPlanNumber(created.number, created.revision)} criado com sucesso!`)
        navigate(`/planos/${created.id}`, { replace: true })
      } else {
        const updated = await planService.update(Number(id), payload)
        setOfficialCalculation(updated.calculation || (updated as any).calculationSummary)
        if (targetStatus === "ACTIVE") {
          toast.success("Plano de Rigging homologado e aprovado com sucesso!")
        } else {
          toast.success("Plano e memorial de cálculo atualizados!")
        }
      }
    } catch {
      toast.error("Erro ao salvar o plano de rigging.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    try {
      await planService.delete(Number(id))
      toast.success("Plano de rigging excluído com sucesso.")
      navigate("/planos")
    } catch {
      toast.error("Não foi possível excluir o plano.")
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !id) return

    const validationErr = validateAttachmentFile(file)
    if (validationErr) {
      toast.error(validationErr)
      return
    }

    setUploading(true)
    try {
      const isImageFile =
        file.type.startsWith("image/") ||
        uploadType === "PHOTO" ||
        /\.(png|jpe?g|webp|gif)$/i.test(file.name)

      const previewPromise = isImageFile
        ? new Promise<string | undefined>((resolve) => {
            const reader = new FileReader()
            reader.onload = () =>
              resolve(typeof reader.result === "string" ? reader.result : undefined)
            reader.onerror = () => resolve(undefined)
            reader.readAsDataURL(file)
          })
        : Promise.resolve(undefined)

      const [uploaded, localPreviewUrl] = await Promise.all([
        attachmentService.upload(Number(id), file, uploadType),
        previewPromise,
      ])

      if (localPreviewUrl) {
        fetchedPreviewIdsRef.current.add(uploaded.id)
      }

      setAttachments((prev) => [
        ...prev,
        localPreviewUrl ? { ...uploaded, previewUrl: localPreviewUrl } : uploaded,
      ])
      toast.success(`Anexo "${file.name}" enviado com sucesso!`)
    } catch {
      toast.error("Falha ao enviar arquivo de anexo.")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  const handleDownloadAttachment = async (att: Attachment) => {
    if (!id) return
    try {
      await attachmentService.download(Number(id), att.id, att.filename)
      toast.success(`Download de ${att.filename} iniciado.`)
    } catch {
      toast.error("Erro ao baixar anexo.")
    }
  }

  const handleDeleteAttachment = async (attId: number) => {
    if (!id) return
    try {
      await attachmentService.delete(Number(id), attId)
      setAttachments((prev) => prev.filter((a) => a.id !== attId))
      toast.success("Anexo excluído.")
    } catch {
      toast.error("Erro ao excluir anexo.")
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center text-muted-foreground text-sm font-medium">
        Carregando dados do workspace...
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6 print:hidden">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 border border-border bg-card px-5 py-4 rounded-2xl shadow-xs transition-colors">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => navigate("/planos")}
              className="text-muted-foreground hover:text-foreground border-border bg-background rounded-xl shrink-0 cursor-pointer"
              title="Voltar para lista de planos"
            >
              <ChevronLeft className="size-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="group relative flex items-center min-w-[230px] sm:min-w-[300px] max-w-md flex-1">
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={loadDesc}
                    readOnly={!canEdit}
                    onChange={(e) => {
                      setLoadDesc(e.target.value)
                      clearFieldError("planStep1", "loadDesc")
                    }}
                    placeholder="Digite o nome do Plano de Rigging..."
                    aria-label="Nome do Plano de Rigging"
                    className={cn(
                      "w-full font-heading text-lg sm:text-xl font-bold text-foreground tracking-tight bg-transparent hover:bg-muted/60 focus:bg-background rounded-lg px-2 py-0.5 -ml-2 pr-7 border border-transparent hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground/75 placeholder:font-semibold",
                      step1Errors.loadDesc && "border-destructive/60 bg-destructive/5"
                    )}
                  />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        titleInputRef.current?.focus()
                        titleInputRef.current?.select()
                      }}
                      title="Clique para editar o nome do Plano de Rigging"
                      className="absolute right-1.5 p-1 text-muted-foreground group-hover:text-primary transition-colors cursor-pointer"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  )}
                </div>

                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-mono font-bold text-primary border border-primary/25 shrink-0">
                  {isNew
                    ? planNumber
                      ? `PR-${planNumber}-REV00`
                      : "PR-NOVO"
                    : formatPlanNumber(planNumber || 0, revision)}
                </span>

                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-mono font-semibold border shrink-0",
                    status === "ACTIVE"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-muted text-muted-foreground border-border"
                  )}
                >
                  {status === "ACTIVE" ? "✓ Homologado" : "Rascunho"}
                </span>

                {!isNew && (
                  <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-sky-700 dark:text-sky-400 border border-sky-500/30 shrink-0">
                    Rev. {revision}
                  </span>
                )}
              </div>

              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {customers.find((c) => c.id === customerId)?.name || "Selecione o cliente na Etapa 1"}
                {" · Dimensionamento guiado em 4 etapas (NBR 15637)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap shrink-0">
            {canEdit && (
              <>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-9 px-3.5 rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  <Save className="size-3.5 mr-1.5" />
                  {saving ? "Salvando..." : "Salvar Plano"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHomologDialogOpen(true)}
                  className={cn(
                    "text-xs font-semibold rounded-xl h-9 px-2.5 cursor-pointer",
                    status === "ACTIVE"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-emerald-500/40 bg-background hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  )}
                  title="Assinatura digital & aceite formal do Engenheiro e Representante do Cliente"
                >
                  <PenTool className="size-3.5 mr-1" />
                  <span className="hidden lg:inline">
                    {status === "ACTIVE" ? "Homologado ✓" : "Homologar"}
                  </span>
                </Button>
              </>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAiCopilotOpen(true)}
              className="border-border bg-background hover:bg-muted text-foreground text-xs font-semibold rounded-xl h-9 px-2.5 cursor-pointer"
              title="Copiloto IA: Registro de demanda e extração automática de ART CREA"
            >
              <Sparkles className="size-3.5 mr-1 text-amber-500" />
              <span>LiftCore IA</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTitleBlockOpen((v) => !v)}
              className={cn(
                "border-border text-xs font-medium rounded-xl h-9 px-2.5 cursor-pointer",
                titleBlockOpen
                  ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-400 font-semibold"
                  : "bg-background hover:bg-muted text-foreground"
              )}
              title="Abrir ou fechar Carimbo Técnico ABNT NBR 15637"
            >
              <FileText className="size-3.5 mr-1 text-amber-500" />
              <span>Carimbo</span>
              {titleBlockOpen ? (
                <ChevronUp className="size-3.5 ml-0.5" />
              ) : (
                <ChevronDown className="size-3.5 ml-0.5" />
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="border-border bg-background hover:bg-muted text-foreground font-semibold text-xs rounded-xl h-9 px-2.5 cursor-pointer"
              title="Exportar Prancha Técnica ABNT em PDF"
            >
              <Printer className="size-3.5 mr-1 text-sky-600 dark:text-sky-400" />
              <span>PDF</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenBasis("utilization")}
              className="border-border bg-background hover:bg-muted text-foreground text-xs rounded-xl h-9 px-2.5 cursor-pointer"
              title="Fórmulas normativas e memorial explicativo (ASME B30.5 / ABNT)"
            >
              <HelpCircle className="size-3.5 mr-1 text-amber-500" />
              <span className="hidden sm:inline">Fórmulas</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAuditDrawerOpen(true)}
              className="border-border bg-background hover:bg-muted text-foreground text-xs rounded-xl h-9 px-2.5 cursor-pointer"
              title="Auditoria & QR Code"
            >
              <FileCheck className="size-3.5 mr-1 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline">Auditoria</span>
            </Button>

            {hasDraftData && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearDraft}
                className="border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground text-xs rounded-xl h-9 px-2.5 cursor-pointer"
                title="Limpar rascunho automático para começar do zero"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            )}

            {!isNew && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleNewRevision}
                  className="border-border bg-background hover:bg-muted text-sky-700 dark:text-sky-400 text-xs rounded-xl h-9 px-2.5 cursor-pointer"
                  title="Criar próxima revisão (R+1)"
                >
                  <History className="size-3.5 mr-1" />
                  <span>R+1</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClonePlan}
                  className="border-border bg-background hover:bg-muted text-foreground text-xs rounded-xl h-9 px-2.5 cursor-pointer"
                  title="Duplicar estudo"
                >
                  <Copy className="size-3.5 mr-1" />
                  <span className="hidden sm:inline">Clonar</span>
                </Button>
              </>
            )}

            {!isNew && canDelete && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                className="border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs rounded-xl h-9 px-2.5 cursor-pointer"
                title="Excluir plano"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        {titleBlockOpen && (
          <div className="animate-in fade-in-50 duration-200">
            <EngineeringTitleBlock
              planNumber={isNew ? "PR-NOVO" : formatPlanNumber(planNumber || 0, revision)}
              revision={revision}
              status={status}
              onStatusChange={setStatus}
              customerName={customers.find((c) => c.id === customerId)?.name || ""}
              address={address}
              planDate={planDate}
              onPlanDateChange={setPlanDate}
              isCritical={((officialCalculation || calculationPreview)?.utilizationRate || 0) > 75}
              readOnly={!canEdit}
              artNumber={artNumber}
              onOpenAudit={() => setAuditDrawerOpen(true)}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 bg-card px-3 py-2.5 rounded-2xl border border-border shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("load")}
              title="Etapa 1: Obra & Carga (Atalho: Alt+1)"
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs font-heading font-semibold rounded-xl transition-all cursor-pointer",
                activeTab === "load"
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Box className="size-3.5" />
              <span>1. Obra & Carga</span>
              {Object.keys(step1Errors).length > 0 ? (
                <span className="size-2 rounded-full bg-red-500" title="Campos pendentes nesta etapa" />
              ) : loadWeightKg > 0 && customerId ? (
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    activeTab === "load" ? "text-primary-foreground" : "text-emerald-600 dark:text-emerald-400"
                  )}
                />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("crane")}
              title="Etapa 2: Guindaste & CAD (Atalho: Alt+2)"
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs font-heading font-semibold rounded-xl transition-all cursor-pointer",
                activeTab === "crane"
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Construction className="size-3.5" />
              <span>2. Guindaste & CAD</span>
              {Object.keys(step2Errors).length > 0 ? (
                <span className="size-2 rounded-full bg-red-500" title="Campos pendentes nesta etapa" />
              ) : craneId && Number(operationRadiusM) > 0 && loadCapacityKg > 0 ? (
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    activeTab === "crane" ? "text-primary-foreground" : "text-emerald-600 dark:text-emerald-400"
                  )}
                />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("rigging")}
              title="Etapa 3: Lingadas BOM (Atalho: Alt+3)"
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs font-heading font-semibold rounded-xl transition-all cursor-pointer",
                activeTab === "rigging"
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Layers className="size-3.5" />
              <span>3. Lingadas (BOM)</span>
              {selectedRigging.length + selectedDevices.length > 0 ? (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold",
                    activeTab === "rigging"
                      ? "bg-zinc-950/85 text-amber-300"
                      : "bg-muted text-foreground border border-border"
                  )}
                >
                  {selectedRigging.length + selectedDevices.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("safety_docs")}
              title="Etapa 4: Solo & Homologação (Atalho: Alt+4)"
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs font-heading font-semibold rounded-xl transition-all cursor-pointer",
                activeTab === "safety_docs"
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <ShieldCheck className="size-3.5" />
              <span>4. Solo & Homologação</span>
              {attachments.length > 0 ? (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold",
                    activeTab === "safety_docs"
                      ? "bg-zinc-950/85 text-amber-300"
                      : "bg-muted text-foreground border border-border"
                  )}
                >
                  {attachments.length}
                </span>
              ) : null}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "all" ? "load" : "all")}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono rounded-xl border transition-all cursor-pointer",
              activeTab === "all"
                ? "bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-400 font-semibold"
                : "border-border text-muted-foreground hover:text-foreground bg-background"
            )}
            title="Alternar entre etapas guiadas ou visão contínua sequencial (Atalho: Alt+5)"
          >
            <Eye className="size-3.5" />
            <span>{activeTab === "all" ? "Modo por Etapas" : "Visão Completa"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {(activeTab === "load" || activeTab === "all") && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                {isNew && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl border border-amber-300/60 bg-amber-50/60 dark:border-amber-800/50 dark:bg-amber-950/20 text-xs">
                    <div className="flex items-center gap-2 font-sans">
                      <Zap className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="font-semibold text-foreground">
                        Preenchimento Rápido p/ Demonstração (1 Clique):
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApplyQuickTemplate("chiller")}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-muted text-foreground font-mono text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        ⚡ Chiller Carrier 3,45 t
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyQuickTemplate("motor")}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-muted text-foreground font-mono text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        ⚡ Motor WEG 4,20 t
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyQuickTemplate("trafo")}
                        className="px-2.5 py-1 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-muted text-foreground font-mono text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        ⚡ Transformador 18,5 t
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-xs">
                    <div className="flex items-center gap-2.5 border-b border-border pb-3.5">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <MapPin className="size-4" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground">
                          Local da Obra & Contratante
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          Identificação do cliente e local da operação
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <Label className="text-xs text-foreground font-semibold">Cliente Contratante *</Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              clearScopeErrors("quickCustomer")
                              setQuickCustOpen(true)
                            }}
                            className="h-6 text-[11px] text-primary hover:text-primary/80 font-semibold flex items-center gap-1 px-2 hover:bg-primary/10 rounded-lg cursor-pointer"
                          >
                            <Plus className="size-3" />
                            <span>Novo Cliente</span>
                          </Button>
                        </div>
                        <Select
                          value={customerId ? String(customerId) : ""}
                          onValueChange={(val) => {
                            setCustomerId(val ? Number(val) : "")
                            clearFieldError("planStep1", "customerId")
                          }}
                          items={customers.map((c) => ({ value: String(c.id), label: c.name }))}
                        >
                          <SelectTrigger
                            aria-invalid={!!step1Errors.customerId}
                            className="w-full bg-background border-input text-foreground text-xs h-10 rounded-xl"
                          >
                            <SelectValue placeholder="Selecione o cliente contratante...">
                              {customers.find((c) => c.id === customerId)?.name}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                            <SelectGroup>
                              {customers.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <FieldError message={step1Errors.customerId} />
                      </div>

                      <div>
                        <Label className="text-xs text-foreground font-semibold mb-1.5 block">
                          Endereço da Operação
                        </Label>
                        <Input
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ex: Av. Sete de Setembro, 1200 - Curitiba/PR"
                          className="bg-background border-input text-xs text-foreground h-10 rounded-xl"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs text-foreground font-semibold mb-1.5 block">
                            Data da Operação *
                          </Label>
                          <DatePicker
                            value={planDate}
                            onChange={(d) => {
                              setPlanDate(d)
                              clearFieldError("planStep1", "planDate")
                            }}
                            className="h-10 bg-background border-input rounded-xl"
                          />
                          <FieldError message={step1Errors.planDate} />
                        </div>

                        <div>
                          <Label className="text-xs text-foreground font-semibold mb-1.5 flex items-center justify-between">
                            <span>Nº Documento</span>
                            <span className="text-[10px] text-muted-foreground font-mono font-normal">Opcional</span>
                          </Label>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2.5 py-2.5 rounded-xl bg-muted border border-border text-primary font-mono font-bold text-xs">
                              PR-
                            </span>
                            <Input
                              type="number"
                              value={planNumber ?? ""}
                              aria-invalid={!!step1Errors.planNumber}
                              onChange={(e) => {
                                setPlanNumber(e.target.value === "" ? undefined : Number(e.target.value))
                                clearFieldError("planStep1", "planNumber")
                              }}
                              placeholder="Auto"
                              className="bg-background border-input text-xs text-foreground font-mono font-bold h-10 rounded-xl flex-1"
                            />
                          </div>
                          <FieldError message={step1Errors.planNumber} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-xs flex flex-col justify-between">
                    <div className="space-y-5">
                      <div className="flex items-center gap-2.5 border-b border-border pb-3.5">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Scale className="size-4" />
                        </div>
                        <div>
                          <h3 className="font-heading text-sm font-bold text-foreground">
                            Peça a Içar & Dimensões
                          </h3>
                          <p className="text-[11px] text-muted-foreground">
                            Massa líquida exclusiva e envoltória geométrica
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <Label className="text-xs text-foreground font-semibold">
                              Nome do Plano de Rigging / Peça a Içar *
                            </Label>
                            <span className="text-[10px] font-mono text-muted-foreground">
                              Título principal
                            </span>
                          </div>
                          <Input
                            value={loadDesc}
                            aria-invalid={!!step1Errors.loadDesc}
                            onChange={(e) => {
                              setLoadDesc(e.target.value)
                              clearFieldError("planStep1", "loadDesc")
                            }}
                            placeholder="Ex: Içamento Chiller Carrier 30XW — Cobertura Bloco B"
                            className="bg-background border-input text-xs text-foreground h-10 rounded-xl font-medium"
                          />
                          <FieldError message={step1Errors.loadDesc} />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <Label className="text-xs text-foreground font-semibold">
                              Peso Líquido da Peça (kg) *
                            </Label>
                            <span className="text-[10px] font-mono text-muted-foreground">
                              Sem acessórios
                            </span>
                          </div>
                          <Input
                            type="number"
                            step="0.1"
                            value={loadWeightKg === 0 ? "" : loadWeightKg}
                            aria-invalid={!!step1Errors.loadWeightKg}
                            onChange={(e) => {
                              setLoadWeightKg(e.target.value === "" ? 0 : Number(e.target.value))
                              clearFieldError("planStep1", "loadWeightKg")
                            }}
                            placeholder="Ex: 3450"
                            className="bg-background border-input text-sm font-data font-bold text-primary h-10 rounded-xl"
                          />
                          <FieldError message={step1Errors.loadWeightKg} />
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <Label className="text-[11px] font-semibold text-foreground mb-1.5 block">
                              Compr. (m) *
                            </Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={lengthM}
                              aria-invalid={!!step1Errors.lengthM}
                              onChange={(e) => {
                                setLengthM(e.target.value)
                                clearFieldError("planStep1", "lengthM")
                              }}
                              placeholder="4.70"
                              className="bg-background border-input text-xs font-data h-10 rounded-xl"
                            />
                            <FieldError message={step1Errors.lengthM} />
                          </div>
                          <div>
                            <Label className="text-[11px] font-semibold text-foreground mb-1.5 block">
                              Largura (m) *
                            </Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={widthM}
                              aria-invalid={!!step1Errors.widthM}
                              onChange={(e) => {
                                setWidthM(e.target.value)
                                clearFieldError("planStep1", "widthM")
                              }}
                              placeholder="1.95"
                              className="bg-background border-input text-xs font-data h-10 rounded-xl"
                            />
                            <FieldError message={step1Errors.widthM} />
                          </div>
                          <div>
                            <Label className="text-[11px] font-semibold text-foreground mb-1.5 block">
                              Altura (m) *
                            </Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={heightM}
                              aria-invalid={!!step1Errors.heightM}
                              onChange={(e) => {
                                setHeightM(e.target.value)
                                clearFieldError("planStep1", "heightM")
                              }}
                              placeholder="2.30"
                              className="bg-background border-input text-xs font-data h-10 rounded-xl"
                            />
                            <FieldError message={step1Errors.heightM} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-border space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Label className="text-[11px] font-semibold text-foreground">
                          Centro de Gravidade (CG Excêntrico — NBR 15637)
                        </Label>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[11px] text-primary">
                            {cgOffsetPct}% / {100 - cgOffsetPct}%
                          </span>
                          {cgOffsetPct !== 50 && (
                            <button
                              type="button"
                              onClick={() => setCgOffsetPct(50)}
                              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted border border-border text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              Centrar 50/50
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="range"
                        min="35"
                        max="65"
                        step="1"
                        value={cgOffsetPct}
                        onChange={(e) => setCgOffsetPct(Number(e.target.value))}
                        className="w-full h-1.5 accent-amber-500 cursor-pointer"
                        title="Simule peças assimétricas com deslocamento do Centro de Gravidade (ex.: Chiller ou Transformador)"
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>Lado A: <strong className="text-foreground">{formatKg((Number(loadWeightKg) || 0) * ((100 - cgOffsetPct) / 100))}</strong></span>
                        <span>{cgOffsetPct === 50 ? "Carga Simétrica" : `Fator assimetria: ${(Math.max(cgOffsetPct, 100 - cgOffsetPct) / 50).toFixed(2)}×`}</span>
                        <span>Lado B: <strong className="text-foreground">{formatKg((Number(loadWeightKg) || 0) * (cgOffsetPct / 100))}</strong></span>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                      <span>
                        Volume:{" "}
                        <strong className="text-foreground font-data">
                          {loadVolumeM3 > 0 ? `${loadVolumeM3.toFixed(2)} m³` : "--"}
                        </strong>
                      </span>
                      <span>
                        Densidade:{" "}
                        <strong className="text-foreground font-data">
                          {loadDensityKgM3 > 0 ? `${loadDensityKgM3} kg/m³` : "--"}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {activeTab === "load" && (
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card shadow-xs">
                    <span className="text-xs text-muted-foreground">
                      Passo 1 de 4 · Preencha o cliente, peso e dimensões para configurar o guindaste.
                    </span>
                    <Button
                      type="button"
                      onClick={handleAdvanceFromStep1}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 px-5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
                    >
                      <span>Avançar para Guindaste & CAD</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}

            {(activeTab === "crane" || activeTab === "all") && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-border pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Construction className="size-4" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground">
                          Guindaste Operante & Cinemática de Lança
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          Ajuste lança, raio e capacidade efetiva com prévia ao vivo no CAD
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={handleSuggestIdealCrane}
                        className="h-8 text-xs font-mono text-emerald-700 dark:text-emerald-300 border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl px-3 cursor-pointer"
                        title="Varre todos os guindastes da frota no banco e seleciona o menor equipamento seguro (≤ 78%)"
                      >
                        <Target className="size-3.5 mr-1.5" />
                        Sugerir Guindaste Ideal
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setComparatorOpen(true)}
                        className="h-8 text-xs font-mono text-primary border-primary/30 hover:bg-primary/10 rounded-xl px-3 cursor-pointer"
                      >
                        <Compass className="size-3.5 mr-1.5" />
                        Comparar Frota
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Label className="text-xs text-foreground font-semibold">Guindaste Principal *</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            clearScopeErrors("quickCrane")
                            setQuickCraneOpen(true)
                          }}
                          className="h-6 text-[11px] text-primary hover:text-primary/80 font-semibold flex items-center gap-1 px-2 hover:bg-primary/10 rounded-lg cursor-pointer"
                        >
                          <Plus className="size-3" />
                          <span>Novo Guindaste</span>
                        </Button>
                      </div>
                      <Select
                        value={craneId ? String(craneId) : ""}
                        onValueChange={(val) => {
                          setCraneId(val ? Number(val) : "")
                          clearFieldError("planStep2", "craneId")
                        }}
                        items={cranes.map((c) => ({
                          value: String(c.id),
                          label: `${c.model} (Cap. ${formatKg(c.nominalCapacityKg)})`,
                        }))}
                      >
                        <SelectTrigger
                          aria-invalid={!!step2Errors.craneId}
                          className="w-full bg-background border-input text-foreground text-xs h-10 rounded-xl font-medium"
                        >
                          <SelectValue placeholder="Selecione o guindaste...">
                            {cranes.find((c) => c.id === craneId)
                              ? `${cranes.find((c) => c.id === craneId)!.model} (Cap. ${formatKg(cranes.find((c) => c.id === craneId)!.nominalCapacityKg)})`
                              : undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                          <SelectGroup>
                            {cranes.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.model} (Cap. {formatKg(c.nominalCapacityKg)})
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FieldError message={step2Errors.craneId} />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Label className="text-xs text-foreground font-semibold">Caminhão de Apoio (Opcional)</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            clearScopeErrors("quickTruck")
                            setQuickTruckOpen(true)
                          }}
                          className="h-6 text-[11px] text-primary hover:text-primary/80 font-semibold flex items-center gap-1 px-2 hover:bg-primary/10 rounded-lg cursor-pointer"
                        >
                          <Plus className="size-3" />
                          <span>Novo Caminhão</span>
                        </Button>
                      </div>
                      <Select
                        value={truckId ? String(truckId) : "none"}
                        onValueChange={(val) => setTruckId(val && val !== "none" ? Number(val) : "")}
                        items={[
                          { value: "none", label: "Nenhum caminhão vinculado" },
                          ...trucks.map((t) => ({
                            value: String(t.id),
                            label: `${t.model} · Placa ${t.plate}`,
                          })),
                        ]}
                      >
                        <SelectTrigger className="w-full bg-background border-input text-foreground text-xs h-10 rounded-xl">
                          <SelectValue placeholder="Nenhum caminhão vinculado">
                            {truckId && trucks.find((t) => t.id === truckId)
                              ? `${trucks.find((t) => t.id === truckId)!.model} · Placa ${trucks.find((t) => t.id === truckId)!.plate}`
                              : "Nenhum caminhão vinculado"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                          <SelectGroup>
                            <SelectItem value="none">Nenhum caminhão vinculado</SelectItem>
                            {trucks.map((t) => (
                              <SelectItem key={t.id} value={String(t.id)}>
                                {t.model} · Placa {t.plate}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-foreground font-semibold block">
                            Compr. da Lança (m) *
                          </Label>
                          <button
                            type="button"
                            onClick={() => handleOpenBasis("kinematics")}
                            className="text-muted-foreground hover:text-primary cursor-pointer"
                            title="Entenda a relação de ângulo e lança"
                          >
                            <HelpCircle className="size-3.5" />
                          </button>
                        </div>
                        <Input
                          type="number"
                          step="0.5"
                          value={boomLengthM}
                          aria-invalid={!!step2Errors.boomLengthM}
                          onChange={(e) => {
                            setBoomLengthM(e.target.value)
                            clearFieldError("planStep2", "boomLengthM")
                            clearFieldError("planStep2", "operationRadiusM")
                          }}
                          placeholder="15.00"
                          className="bg-background text-xs font-data font-bold h-10 rounded-xl"
                        />
                        <input
                          type="range"
                          min="8"
                          max="45"
                          step="0.5"
                          value={Math.min(45, Math.max(8, Number(boomLengthM) || 15))}
                          onChange={(e) => {
                            setBoomLengthM(Number(e.target.value).toFixed(2))
                            clearFieldError("planStep2", "boomLengthM")
                            clearFieldError("planStep2", "operationRadiusM")
                          }}
                          className="w-full h-1.5 accent-amber-500 cursor-pointer"
                          title="Arraste para simular o comprimento da lança ao vivo no CAD"
                        />
                        <FieldError message={step2Errors.boomLengthM} />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-foreground font-semibold block">
                            Raio de Operação (m) *
                          </Label>
                          <button
                            type="button"
                            onClick={() => handleOpenBasis("kinematics")}
                            className="text-muted-foreground hover:text-primary cursor-pointer"
                            title="Entenda o raio de trabalho e isolamento NR-18"
                          >
                            <HelpCircle className="size-3.5" />
                          </button>
                        </div>
                        <Input
                          type="number"
                          step="0.5"
                          value={operationRadiusM}
                          aria-invalid={!!step2Errors.operationRadiusM}
                          onChange={(e) => {
                            setOperationRadiusM(e.target.value)
                            clearFieldError("planStep2", "operationRadiusM")
                          }}
                          placeholder="5.00"
                          className="bg-background text-xs font-data font-bold h-10 rounded-xl"
                        />
                        <input
                          type="range"
                          min="2.5"
                          max={Math.max(4, (Number(boomLengthM) || 15) * 0.92)}
                          step="0.5"
                          value={Math.min(
                            Math.max(4, (Number(boomLengthM) || 15) * 0.92),
                            Math.max(2.5, Number(operationRadiusM) || 5)
                          )}
                          onChange={(e) => {
                            setOperationRadiusM(Number(e.target.value).toFixed(2))
                            clearFieldError("planStep2", "operationRadiusM")
                          }}
                          className="w-full h-1.5 accent-amber-500 cursor-pointer"
                          title="Arraste para simular o raio de operação ao vivo no CAD"
                        />
                        <FieldError message={step2Errors.operationRadiusM} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs text-foreground font-semibold block">
                          Capacidade do Guindaste neste Raio (kg) *
                        </Label>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {craneId && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = !autoSyncChart
                                setAutoSyncChart(next)
                                if (next && interpolatedChart) {
                                  setLoadCapacityKg(interpolatedChart.capacityKg)
                                  clearFieldError("planStep2", "loadCapacityKg")
                                  toast.success(
                                    `Capacidade sincronizada pela tabela (${Number(operationRadiusM || 5).toFixed(1)}m de raio): ${formatKg(interpolatedChart.capacityKg)}`
                                  )
                                }
                              }}
                              className={cn(
                                "text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg border transition-colors cursor-pointer",
                                autoSyncChart
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/40"
                                  : "bg-muted text-muted-foreground border-border hover:text-foreground"
                              )}
                              title="Calcula automaticamente quanto o guindaste aguenta levantar nesta distância (raio) e lança"
                            >
                              {autoSyncChart ? "✓ Tabela Automática" : "⚡ Usar Tabela Automática"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenBasis("capacity")}
                            className="text-xs text-primary hover:underline font-mono font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Clique para entender por que a capacidade diminui conforme o raio aumenta"
                          >
                            <HelpCircle className="size-3.5" />
                            <span>Por quê?</span>
                          </button>
                        </div>
                      </div>
                      <div className="relative">
                        <Input
                          type="number"
                          step="100"
                          value={loadCapacityKg === 0 ? "" : loadCapacityKg}
                          aria-invalid={!!step2Errors.loadCapacityKg}
                          onChange={(e) => {
                            setAutoSyncChart(false)
                            setLoadCapacityKg(e.target.value === "" ? 0 : Number(e.target.value))
                            clearFieldError("planStep2", "loadCapacityKg")
                          }}
                          placeholder="Ex: 21000"
                          className="bg-background border-sky-500/50 text-sm font-data font-bold text-sky-800 dark:text-sky-300 h-10 rounded-xl pr-36"
                        />
                        {loadCapacityKg > 0 && (
                          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/25 text-xs font-mono font-bold text-sky-800 dark:text-sky-300">
                            = {(loadCapacityKg / 1000).toFixed(1).replace(".", ",")} t ({formatKg(loadCapacityKg)})
                          </span>
                        )}
                      </div>
                      {interpolatedChart && selectedCraneObj && (
                        <p className="text-xs text-muted-foreground leading-snug">
                          De <strong className="text-foreground">{(selectedCraneObj.nominalCapacityKg / 1000).toFixed(0)} t</strong> máx. junto ao caminhão, a{" "}
                          <strong className="text-foreground">{Number(operationRadiusM || 5).toFixed(1).replace(".", ",")} m de distância</strong> o guindaste suporta{" "}
                          <strong className="text-sky-700 dark:text-sky-300">{formatKg(loadCapacityKg)} ({(loadCapacityKg / 1000).toFixed(1).replace(".", ",")} t)</strong>.
                        </p>
                      )}
                      <FieldError message={step2Errors.loadCapacityKg} />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="size-4 text-amber-500" />
                        <div>
                          <span className="text-xs font-heading font-bold text-foreground">
                            Verificação de Obstáculo / Interferência em Obra
                          </span>
                          <span className="text-[11px] text-muted-foreground ml-2 hidden sm:inline">
                            (Muro, Pipe-Rack, Platibanda ou Edificação)
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setObstacleEnabled((v) => !v)}
                        className={cn(
                          "px-3 py-1 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer",
                          obstacleEnabled
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300"
                            : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        {obstacleEnabled ? "✓ Obstáculo Ativo no CAD" : "+ Simular Obstáculo no CAD"}
                      </button>
                    </div>

                    {obstacleEnabled && (
                      <div className="mt-3.5 p-4 rounded-xl bg-muted/40 border border-border grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in-50 duration-150">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <Label className="text-xs font-semibold text-foreground">
                              Distância do Giro até o Obstáculo (m)
                            </Label>
                            <span className="font-mono font-bold text-primary">
                              {obstacleDistanceM.toFixed(1)} m
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1.5"
                            max={Math.max(5, (Number(operationRadiusM) || 8) + 2)}
                            step="0.5"
                            value={obstacleDistanceM}
                            onChange={(e) => setObstacleDistanceM(Number(e.target.value))}
                            className="w-full h-1.5 accent-amber-500 cursor-pointer"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <Label className="text-xs font-semibold text-foreground">
                              Altura do Muro / Pipe-Rack (m)
                            </Label>
                            <span className="font-mono font-bold text-primary">
                              {obstacleHeightM.toFixed(1)} m
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1.0"
                            max="22.0"
                            step="0.5"
                            value={obstacleHeightM}
                            onChange={(e) => setObstacleHeightM(Number(e.target.value))}
                            className="w-full h-1.5 accent-amber-500 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                    {(() => {
                      const lM = Math.max(1, Number(boomLengthM) || 15)
                      const rM = Math.max(0.5, Number(operationRadiusM) || 5)
                      const cosT = Math.min(1, Math.max(0.08, rM / lM))
                      const thetaDegLive = (Math.acos(cosT) * 180) / Math.PI
                      const tipHeightLive = lM * Math.sin((thetaDegLive * Math.PI) / 180) + 1.8
                      const momentTfM = (liveGrossLoadKg / 1000) * rM
                      const isoRadiusM = rM + 2.0
                      const angleOk = thetaDegLive >= 30 && thetaDegLive <= 75
                      return (
                        <div className="pt-3 border-t border-border space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-foreground">
                              Memória Cinemática &amp; Fórmulas ao Vivo
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenBasis("kinematics")}
                              className="text-[11px] font-mono font-semibold text-primary hover:underline cursor-pointer"
                            >
                              Abrir Memorial Trigonométrico (?)
                            </button>
                          </div>
                          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono uppercase text-muted-foreground">Ângulo Lança (θ)</span>
                                <span
                                  className={cn(
                                    "text-[9px] font-mono font-bold px-1.5 py-0.5 rounded",
                                    angleOk
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                  )}
                                >
                                  {angleOk ? "Ideal 30–75°" : "Atenção"}
                                </span>
                              </div>
                              <p className="font-data font-bold text-base text-foreground">
                                {thetaDegLive.toFixed(1).replace(".", ",")}°
                              </p>
                              <p className="text-[10px] font-mono text-muted-foreground">θ = arccos(R / L)</p>
                            </div>

                            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1">
                              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Altura Ponta (H)</span>
                              <p className="font-data font-bold text-base text-sky-700 dark:text-sky-400">
                                {tipHeightLive.toFixed(2).replace(".", ",")} m
                              </p>
                              <p className="text-[10px] font-mono text-muted-foreground">H = L·sen(θ) + 1,8m</p>
                            </div>

                            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1">
                              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Momento Tombador</span>
                              <p className="font-data font-bold text-base text-amber-700 dark:text-amber-400">
                                {momentTfM.toFixed(1).replace(".", ",")} tf·m
                              </p>
                              <p className="text-[10px] font-mono text-muted-foreground">M = Bruta(t) × Raio(m)</p>
                            </div>

                            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1">
                              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Isolamento NR-18</span>
                              <p className="font-data font-bold text-base text-foreground">
                                {isoRadiusM.toFixed(2).replace(".", ",")} m
                              </p>
                              <p className="text-[10px] font-mono text-muted-foreground">R_iso = Raio + 2,00m</p>
                            </div>
                          </div>
                        </div>
                      )
                    })()}

                    <div className="pt-3.5 mt-3.5 border-t border-border space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Wind
                            className={cn(
                              "size-4",
                              windSpeedMs > 13.8
                                ? "text-red-600 dark:text-red-400"
                                : windSpeedMs > 9.8
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            )}
                          />
                          <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-foreground">
                            Simulação Rápida de Vento (NR-18.14 / ASME B30.5)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-foreground">
                            {windSpeedMs.toFixed(1)} m/s{" "}
                            <span className="text-muted-foreground font-normal">
                              ({(windSpeedMs * 3.6).toFixed(0)} km/h)
                            </span>
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border",
                              windSpeedMs > 13.8
                                ? "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40"
                                : windSpeedMs > 9.8
                                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40"
                                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                            )}
                          >
                            {windSpeedMs > 13.8
                              ? "BLOQUEADO NR-18"
                              : windSpeedMs > 9.8
                              ? "ATENÇÃO"
                              : "LIBERADO"}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setWindSpeedMs(4.0)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-[11px] font-mono border transition-all cursor-pointer",
                            windSpeedMs <= 9.8
                              ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-800 dark:text-emerald-300 font-bold shadow-2xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                          )}
                        >
                          🍃 4,0 m/s (Normal — Operação Liberada)
                        </button>
                        <button
                          type="button"
                          onClick={() => setWindSpeedMs(10.5)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-[11px] font-mono border transition-all cursor-pointer",
                            windSpeedMs > 9.8 && windSpeedMs <= 13.8
                              ? "bg-amber-500/15 border-amber-500/50 text-amber-800 dark:text-amber-300 font-bold shadow-2xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                          )}
                        >
                          ⚠️ 10,5 m/s (Atenção &gt; 9,8 m/s)
                        </button>
                        <button
                          type="button"
                          onClick={() => setWindSpeedMs(14.5)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-[11px] font-mono border transition-all cursor-pointer",
                            windSpeedMs > 13.8
                              ? "bg-red-500/15 border-red-500/50 text-red-700 dark:text-red-300 font-bold shadow-2xs"
                              : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                          )}
                        >
                          🛑 14,5 m/s (Bloqueio NR-18 &gt; 13,8 m/s)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {cranes.length > 0 && (
                  <div className="rounded-2xl border border-border bg-card p-5 space-y-3.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          <Scale className="size-4" />
                        </div>
                        <div>
                          <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
                            Matriz Comparativa da Frota neste Raio &amp; Lança
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Comparativo ao vivo para{" "}
                            <strong className="text-foreground">
                              {formatKg(liveGrossLoadKg > 0 ? liveGrossLoadKg : 3500)}
                            </strong>{" "}
                            a{" "}
                            <strong className="text-foreground">
                              {(Number(operationRadiusM) > 0 ? Number(operationRadiusM) : 5).toFixed(1).replace(".", ",")} m
                            </strong>{" "}
                            de raio e{" "}
                            <strong className="text-foreground">
                              {(Number(boomLengthM) > 0 ? Number(boomLengthM) : 15).toFixed(1).replace(".", ",")} m
                            </strong>{" "}
                            de lança (clique para selecionar)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFleetMatrixOpen((v) => !v)}
                        className="px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-mono text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                      >
                        {fleetMatrixOpen ? (
                          <>
                            <span>Ocultar Matriz</span>
                            <ChevronUp className="size-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Expandir Frota ({cranes.length})</span>
                            <ChevronDown className="size-3.5" />
                          </>
                        )}
                      </button>
                    </div>

                    {fleetMatrixOpen &&
                      (() => {
                        const targetBoom = Number(boomLengthM) > 0 ? Number(boomLengthM) : 15
                        const targetRadius = Number(operationRadiusM) > 0 ? Number(operationRadiusM) : 5
                        const targetLoadKg = liveGrossLoadKg > 0 ? liveGrossLoadKg : 3500
                        const evaluated = cranes
                          .map((crane) => {
                            const res = interpolateCraneCapacity({
                              nominalCapacityKg: crane.nominalCapacityKg,
                              boomLengthM: targetBoom,
                              operationRadiusM: targetRadius,
                              craneModel: crane.model,
                            })
                            const utilPct = res.capacityKg > 0 ? (targetLoadKg / res.capacityKg) * 100 : 999
                            return { crane, res, utilPct }
                          })
                          .sort((a, b) => a.crane.nominalCapacityKg - b.crane.nominalCapacityKg)
                        const idealCraneId = evaluated.find((item) => item.utilPct <= 78)?.crane.id

                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 pt-1">
                            {evaluated.map(({ crane, res, utilPct }) => {
                              const isSelected = crane.id === craneId
                              const isIdeal = crane.id === idealCraneId
                              const isOver = utilPct > 100
                              const isWarn = !isOver && utilPct > 78
                              return (
                                <button
                                  key={crane.id}
                                  type="button"
                                  onClick={() => {
                                    setCraneId(crane.id)
                                    if (!Number(boomLengthM)) setBoomLengthM(targetBoom.toFixed(2))
                                    if (!Number(operationRadiusM)) setOperationRadiusM(targetRadius.toFixed(2))
                                    setAutoSyncChart(true)
                                    setLoadCapacityKg(res.capacityKg)
                                    clearFieldError("planStep2", "craneId")
                                    clearFieldError("planStep2", "loadCapacityKg")
                                    toast.success(
                                      `${crane.model} selecionado — Cap. ${formatKg(res.capacityKg)} (${utilPct.toFixed(1).replace(".", ",")}%)`
                                    )
                                  }}
                                  className={cn(
                                    "text-left rounded-xl border p-3 transition-all cursor-pointer space-y-2",
                                    isSelected
                                      ? "border-primary bg-primary/5 ring-1 ring-primary/40 shadow-xs"
                                      : isOver
                                      ? "border-red-300/60 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/15 hover:border-red-400"
                                      : isIdeal
                                      ? "border-emerald-400/70 dark:border-emerald-700/60 bg-emerald-50/40 dark:bg-emerald-950/15 hover:border-emerald-500"
                                      : "border-border bg-muted/30 hover:bg-muted/60 hover:border-foreground/25"
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <p className="text-xs font-heading font-bold text-foreground truncate">
                                        {crane.model}
                                      </p>
                                      <p className="text-[10px] font-mono text-muted-foreground">
                                        Nominal: {formatKg(crane.nominalCapacityKg)}
                                      </p>
                                    </div>
                                    <span
                                      className={cn(
                                        "px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border shrink-0",
                                        isOver
                                          ? "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35"
                                          : isWarn
                                          ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35"
                                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                                      )}
                                    >
                                      {isOver
                                        ? "SOBRECARGA >100%"
                                        : isWarn
                                        ? "ATENÇÃO >78%"
                                        : "IDEAL"}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-border/60">
                                    <span className="text-muted-foreground">
                                      Cap:{" "}
                                      <strong className="text-foreground font-data">
                                        {formatKg(res.capacityKg)}
                                      </strong>
                                    </span>
                                    <span
                                      className={cn(
                                        "font-data font-bold",
                                        isOver
                                          ? "text-red-600 dark:text-red-400"
                                          : isWarn
                                          ? "text-amber-700 dark:text-amber-400"
                                          : "text-emerald-700 dark:text-emerald-400"
                                      )}
                                    >
                                      {utilPct.toFixed(1).replace(".", ",")}% uso
                                    </span>
                                  </div>

                                  {(isSelected || isIdeal) && (
                                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                      {isSelected && (
                                        <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[9px] font-mono font-bold">
                                          ✓ Selecionado
                                        </span>
                                      )}
                                      {isIdeal && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-mono font-bold">
                                          ★ Mais Econômico Ideal (≤ 78%)
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )
                      })()}
                  </div>
                )}

                <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
                  <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="size-2.5 rounded-full bg-sky-600 dark:bg-sky-400 animate-pulse" />
                      <span className="font-heading font-bold text-foreground text-sm">
                        Simulador CAD de Elevação Vetorial
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleOpenBasis("kinematics")}
                        className="text-xs text-primary hover:underline font-mono font-semibold flex items-center gap-1.5 cursor-pointer"
                        title="Ver trigonometria do triângulo de içamento"
                      >
                        <HelpCircle className="size-3.5" />
                        <span>Trigonometria (?)</span>
                      </button>
                      <span className="text-[11px] text-muted-foreground font-mono font-semibold hidden sm:inline">
                        ÂNGULO AUTOMÁTICO · ASME B30.5
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <RiggingCanvas2D
                      radiusM={Number(operationRadiusM) || 5.0}
                      boomLengthM={Number(boomLengthM) || 15.0}
                      loadWidthM={Number(widthM) || 2.4}
                      loadHeightM={Number(heightM) || 2.0}
                      loadWeightKg={loadWeightKg}
                      grossWeightKg={liveGrossLoadKg}
                      capacityAtRadiusKg={(officialCalculation || calculationPreview)?.loadCapacityKg || 5000}
                      utilizationRate={(officialCalculation || calculationPreview)?.utilizationRate || 0}
                      safetyStatus={(officialCalculation || calculationPreview)?.safetyStatus || "OK"}
                      craneModel={selectedCraneObj?.model}
                      truckModel={trucks.find((t) => t.id === truckId)?.model}
                      loadDescription={loadDesc}
                      outriggerReactions={{
                        rDE: outriggerPhysics.rDE,
                        rDD: outriggerPhysics.rDD,
                        rTE: outriggerPhysics.rTE,
                        rTD: outriggerPhysics.rTD,
                        maxReactionT: outriggerPhysics.maxReactionT,
                        criticalPadCode: outriggerPhysics.criticalPadCode,
                        status: outriggerPhysics.status,
                      }}
                      riggingSummary={cadRiggingSummary}
                      cgOffsetPct={cgOffsetPct}
                      obstacle={{
                        enabled: obstacleEnabled,
                        distanceM: obstacleDistanceM,
                        heightM: obstacleHeightM,
                      }}
                      onOpenExplanation={(topic) => handleOpenBasis((topic as CalculationTopic) || "utilization")}
                    />
                  </div>
                </div>

                {activeTab === "crane" && (
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card shadow-xs">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveTab("load")}
                      className="border-border text-foreground hover:bg-muted text-xs h-10 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                      <span>Voltar para Obra & Carga</span>
                    </Button>
                    <Button
                      type="button"
                      onClick={handleAdvanceFromStep2}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 px-5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
                    >
                      <span>Avançar para Lingadas (BOM)</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}

            {(activeTab === "rigging" || activeTab === "all") && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                {activeTab === "rigging" && (
                  <div className="p-4 bg-card border border-border rounded-2xl font-mono text-xs flex flex-wrap items-center justify-between gap-3 shadow-sm">
                    <div>
                      <span className="text-muted-foreground uppercase text-[10px] block font-sans">Peça a Içar:</span>
                      <span className="text-foreground font-heading font-bold text-sm">{loadDesc || "Peça a definir"}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-muted-foreground text-[10px] block font-sans">Peso Líquido:</span>
                        <span className="font-data font-bold text-amber-600 dark:text-amber-400">{formatKg(loadWeightKg)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-[10px] block font-sans">Raio / Lança:</span>
                        <span className="font-data text-foreground">
                          {operationRadiusM || "0.00"}m / {boomLengthM || "0.00"}m
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-[10px] block font-sans">Capacidade no Raio:</span>
                        <span className="font-data text-sky-700 dark:text-sky-400 font-semibold">{formatKg(loadCapacityKg)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-border bg-card p-1 overflow-hidden shadow-sm">
                  <RiggingItemsTable
                    selectedRigging={selectedRigging}
                    onRiggingChange={setSelectedRigging}
                    selectedDevices={selectedDevices}
                    onDevicesChange={setSelectedDevices}
                    riggingCatalog={riggingCatalog}
                    deviceCatalog={liftingDeviceCatalog}
                    grossLoadKg={(officialCalculation || calculationPreview)?.grossLoadKg || Number(loadWeightKg) || 0}
                    readOnly={!canEdit}
                  />
                </div>

                {activeTab === "rigging" && (
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card shadow-xs">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveTab("crane")}
                      className="border-border text-foreground hover:bg-muted text-xs h-9 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                      <span>Voltar para Guindaste & Raio</span>
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setActiveTab("safety_docs")}
                      className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold text-xs h-9 px-5 rounded-xl shadow-sm flex items-center gap-2 cursor-pointer"
                    >
                      <span>Avançar para Patolamento & Dossiê</span>
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            )}

            {(activeTab === "safety_docs" || activeTab === "all") && (
              <div className="space-y-5 animate-in fade-in-50 duration-200">
                <div className="rounded-2xl border border-border bg-card p-1 overflow-hidden shadow-sm">
                  <OutriggerPressurePanel
                    grossLoadKg={liveGrossLoadKg}
                    operationRadiusM={Number(operationRadiusM) || 5.0}
                    boomLengthM={Number(boomLengthM) || 15.0}
                    craneModel={selectedCraneObj?.model}
                    craneCapacityKg={selectedCraneObj?.nominalCapacityKg || 45000}
                    soilId={soilId}
                    onSoilChange={setSoilId}
                    matId={matId}
                    onMatChange={setMatId}
                    quadrant={quadrant}
                    onQuadrantChange={setQuadrant}
                  />
                </div>

                <div className="rounded-2xl border border-border bg-card p-1 overflow-hidden shadow-sm">
                  <WindTelemetryCard
                    windSpeedMs={windSpeedMs}
                    onWindSpeedChange={setWindSpeedMs}
                    loadLengthM={Number(lengthM) || 2.4}
                    loadHeightM={Number(heightM) || 2.0}
                    boomLengthM={Number(boomLengthM) || 15.0}
                    readOnly={!canEdit}
                  />
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <FileCheck className="size-4 text-amber-500" />
                      <h3 className="font-heading text-sm font-bold text-foreground uppercase tracking-wide">
                        Dossiê Técnico & Anexos Regulamentares
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {attachments.length} arquivo(s) vinculado(s)
                    </span>
                  </div>

                  {isNew ? (
                    <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                          <FileText className="size-5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider font-heading">
                            Estudo de Rigging em Elaboração Inicial
                          </h4>
                          <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed font-sans">
                            Para importar e vincular ARTs averbadas no CREA, laudos de inspeção mecânica (END) e arquivos CAD/PDF ao dossiê operacional, salve este estudo primeiro.
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 flex items-center justify-end">
                        <Button
                          type="button"
                          onClick={() => handleSave()}
                          disabled={saving}
                          className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold text-xs h-9 px-4 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="size-3.5" />
                          <span>{saving ? "Salvando..." : "Salvar Plano Agora para Habilitar Anexos"}</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {canAttach && (
                        <div className="p-4 rounded-xl border-2 border-dashed border-border bg-muted/30 space-y-4">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex-1 space-y-1.5">
                              <Label className="text-xs uppercase font-mono tracking-wider text-foreground flex items-center gap-1.5">
                                <FileCheck className="size-3.5 text-amber-500" />
                                <span>Tipo de Documento a Importar:</span>
                              </Label>
                              <Select
                                value={uploadType}
                                onValueChange={(val) => {
                                  if (val) setUploadType(val as AttachmentType)
                                }}
                                items={Object.entries(ATTACHMENT_TYPE_META).map(([key, meta]) => ({
                                  value: key,
                                  label: meta.label,
                                }))}
                              >
                                <SelectTrigger className="w-full sm:min-w-[340px] h-10 rounded-xl bg-card border-input text-xs text-foreground font-medium">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover border-border text-popover-foreground rounded-xl">
                                  <SelectGroup>
                                    {Object.entries(ATTACHMENT_TYPE_META).map(([key, meta]) => (
                                      <SelectItem key={key} value={key} className="text-xs py-2">
                                        <span className="font-semibold text-foreground">{meta.label}</span>
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="shrink-0 self-start lg:self-end">
                              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-bold text-xs uppercase tracking-wider cursor-pointer shadow-sm transition-all">
                                <FileUp className="size-4" />
                                <span>
                                  {uploading ? "Enviando arquivo..." : "Importar e Anexar Documento"}
                                </span>
                                <input
                                  type="file"
                                  onChange={handleFileUpload}
                                  disabled={uploading}
                                  className="hidden"
                                  accept=".pdf,.png,.jpg,.jpeg,.webp,.dwg,.dxf"
                                />
                              </label>
                            </div>
                          </div>

                          {(() => {
                            const spec = ATTACHMENT_SPECS[uploadType] || ATTACHMENT_SPECS.OTHER
                            return (
                              <div className="border border-amber-500/30 bg-amber-500/5 rounded-xl p-3.5 space-y-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 pb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-mono uppercase text-muted-foreground">
                                      Documento:
                                    </span>
                                    <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border", spec.badgeClass)}>
                                      {spec.badge}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5">
                                    <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                                    {spec.badgeText}
                                  </span>
                                </div>
                                <div className="font-semibold text-foreground text-xs font-heading">
                                  {spec.title}
                                </div>
                                <p className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                                  {spec.description}
                                </p>
                              </div>
                            )
                          })()}
                        </div>
                      )}

                      {attachments.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic p-3 text-center">
                          Nenhum arquivo ou documento anexado a este plano de rigging.
                        </p>
                      ) : (
                        <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                          {attachments.map((att) => {
                            const meta = ATTACHMENT_TYPE_META[att.type]
                            const spec = ATTACHMENT_SPECS[att.type] || ATTACHMENT_SPECS.OTHER
                            return (
                              <div
                                key={att.id}
                                className="flex items-center justify-between p-3.5 bg-card hover:bg-muted/50 text-xs transition-colors gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {att.previewUrl ? (
                                    <img
                                      src={att.previewUrl}
                                      alt={att.filename}
                                      className="size-12 rounded-lg object-cover border border-border shrink-0 bg-muted"
                                    />
                                  ) : (
                                    <FileText className="size-4 text-amber-500 shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="font-semibold text-foreground truncate">{att.filename}</p>
                                      <span className={cn("px-1.5 py-0.2 rounded-md text-[9px] font-mono font-bold border shrink-0", spec.badgeClass)}>
                                        {meta?.short || att.type}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground font-data mt-0.5">
                                      {spec.title} · {formatBytes(att.sizeBytes)} · Enviado em {att.createdAt.slice(0, 10)}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    onClick={() => handleDownloadAttachment(att)}
                                    className="border-border bg-card text-foreground hover:bg-muted rounded-lg h-7 cursor-pointer"
                                  >
                                    Baixar
                                  </Button>
                                  {canAttach && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() => handleDeleteAttachment(att.id)}
                                      className="text-muted-foreground hover:text-red-600 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {(() => {
                  const calc = officialCalculation || calculationPreview
                  const utilization = calc?.utilizationRate || 0
                  const isCriticalRate = utilization > 75
                  const isOverloaded = utilization > 100
                  const grossKg = calc?.grossLoadKg || Number(loadWeightKg) || 0
                  const crane = cranes.find((c) => c.id === craneId)?.model || "Guindaste não selecionado"

                  return (
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div
                            className={cn(
                              "p-2.5 rounded-xl border flex items-center justify-center shrink-0",
                              isOverloaded
                                ? "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
                                : isCriticalRate
                                ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                            )}
                          >
                            {isOverloaded || isCriticalRate ? (
                              <AlertTriangle className="size-5" />
                            ) : (
                              <CheckCircle2 className="size-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-heading text-sm font-bold text-foreground">
                                Veredito Executivo & Homologação
                              </h3>
                              <span
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono border",
                                  status === "ACTIVE"
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                                    : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                )}
                              >
                                {status === "ACTIVE" ? "✓ HOMOLOGADO" : "EM ELABORAÇÃO"}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                              <span>
                                Carga Bruta:{" "}
                                <strong className="text-foreground font-mono">
                                  {(grossKg / 1000).toFixed(2)} t
                                </strong>
                              </span>
                              <span>·</span>
                              <span>
                                Raio:{" "}
                                <strong className="text-foreground font-mono">
                                  {operationRadiusM || "0.0"} m
                                </strong>{" "}
                                ({crane})
                              </span>
                              <span>·</span>
                              <span>
                                Utilização:{" "}
                                <strong
                                  className={cn(
                                    "font-mono font-bold",
                                    isOverloaded
                                      ? "text-red-600 dark:text-red-400"
                                      : isCriticalRate
                                      ? "text-amber-600 dark:text-amber-400"
                                      : "text-emerald-600 dark:text-emerald-400"
                                  )}
                                >
                                  {utilization.toFixed(1)}%
                                </strong>
                              </span>
                            </p>
                          </div>
                        </div>

                        {canEdit && (
                          <div className="flex items-center gap-2 shrink-0">
                            {status === "ACTIVE" ? (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleSave("DRAFT")}
                                disabled={saving}
                                className="border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-semibold text-xs h-10 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="size-4" />
                                <span>✓ Homologado (Reabrir Rascunho)</span>
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                onClick={() => handleSave("ACTIVE")}
                                disabled={saving || isOverloaded}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 px-4 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                                title={
                                  isOverloaded
                                    ? "Não é permitido homologar plano em sobrecarga (> 100%)"
                                    : "Homologar e aprovar plano de rigging"
                                }
                              >
                                <CheckCircle2 className="size-4" />
                                <span>{saving ? "Homologando..." : "Homologar & Fechar Plano"}</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })()}

                {activeTab === "safety_docs" && (
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card shadow-xs">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveTab("rigging")}
                      className="border-border text-foreground hover:bg-muted text-xs h-10 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                      <span>Voltar para Lingadas</span>
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleSave()}
                      disabled={saving}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 px-6 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="size-4" />
                      <span>{saving ? "Salvando..." : "Salvar Estudo de Rigging"}</span>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 sticky top-20">
            <CalculationPanel
              calculation={officialCalculation || calculationPreview}
              loadWeightKg={Number(loadWeightKg) || 0}
              riggingWeightKg={selectedRigging.reduce((acc, sr) => {
                const it = riggingCatalog.find((r) => r.id === sr.itemId)
                return acc + (it?.unitWeightKg ?? it?.weightKg ?? 0) * sr.quantity
              }, 0)}
              liftingDeviceWeightKg={selectedDevices.reduce((acc, sd) => {
                const it = liftingDeviceCatalog.find((d) => d.id === sd.deviceId)
                return acc + (it?.unitWeightKg ?? it?.weightKg ?? 0) * sd.quantity
              }, 0)}
              radiusM={Number(operationRadiusM) || 5.0}
              boomLengthM={Number(boomLengthM) || 15.0}
              craneModel={cranes.find((c) => c.id === craneId)?.model}
              windSpeedMs={windSpeedMs}
              soilBearingPressureTfM2={outriggerPhysics.groundPressureTPerM2}
              soilAllowableTfM2={outriggerPhysics.soilCapacityTPerM2}
              soilStatus={outriggerPhysics.status}
              isLivePreview={!officialCalculation}
            />
          </div>
        </div>

        <DeleteConfirmationDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Excluir Plano de Rigging"
          description="Esta ação excluirá permanentemente o plano, configurações e anexos em cascata."
          itemName={formatPlanNumber(planNumber || 0, revision)}
          onConfirm={handleDelete}
        />

        <Dialog
          open={quickCustOpen}
          onOpenChange={(open) => {
            setQuickCustOpen(open)
            if (!open) clearScopeErrors("quickCustomer")
          }}
        >
          <DialogContent className="sm:max-w-md bg-card border-border text-card-foreground rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground font-heading">
                Cadastrar Novo Cliente
              </DialogTitle>
            </DialogHeader>
            <form noValidate onSubmit={handleQuickCreateCustomer} className="space-y-4 pt-2">
              <div>
                <Label className="text-xs text-foreground font-semibold">
                  Razão Social / Nome Fantasia *
                </Label>
                <Input
                  value={quickCustName}
                  aria-invalid={!!quickCustErrors.name}
                  onChange={(e) => {
                    setQuickCustName(e.target.value)
                    clearFieldError("quickCustomer", "name")
                  }}
                  placeholder="Ex: Petrobras S.A."
                  className="mt-1.5 h-10"
                  autoFocus
                />
                <FieldError message={quickCustErrors.name} />
              </div>
              <div>
                <Label className="text-xs text-foreground font-semibold">CNPJ (Opcional)</Label>
                <Input
                  value={quickCustCnpj}
                  aria-invalid={!!quickCustErrors.cnpj}
                  onChange={(e) => {
                    setQuickCustCnpj(maskCnpj(e.target.value))
                    clearFieldError("quickCustomer", "cnpj")
                  }}
                  placeholder="00.000.000/0000-00"
                  className="mt-1.5 h-10 font-data"
                />
                <FieldError message={quickCustErrors.cnpj} />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuickCustOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={quickCustSaving}
                  className="bg-primary text-primary-foreground font-bold"
                >
                  {quickCustSaving ? "Salvando..." : "Cadastrar e Selecionar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={quickCraneOpen}
          onOpenChange={(open) => {
            setQuickCraneOpen(open)
            if (!open) clearScopeErrors("quickCrane")
          }}
        >
          <DialogContent className="sm:max-w-md bg-card border-border text-card-foreground rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground font-heading">
                Cadastrar Guindaste na Frota
              </DialogTitle>
            </DialogHeader>
            <form noValidate onSubmit={handleQuickCreateCrane} className="space-y-4 pt-2">
              <div>
                <Label className="text-xs text-foreground font-semibold">Modelo do Guindaste *</Label>
                <Input
                  value={quickCraneModel}
                  aria-invalid={!!quickCraneErrors.model}
                  onChange={(e) => {
                    setQuickCraneModel(e.target.value)
                    clearFieldError("quickCrane", "model")
                  }}
                  placeholder="Ex: Liebherr LTM 1100-4.2"
                  className="mt-1.5 h-10"
                  autoFocus
                />
                <FieldError message={quickCraneErrors.model} />
              </div>
              <div>
                <Label className="text-xs text-foreground font-semibold">Capacidade Nominal (kg) *</Label>
                <Input
                  type="number"
                  value={quickCraneCapKg}
                  aria-invalid={!!quickCraneErrors.nominalCapacityKg}
                  onChange={(e) => {
                    setQuickCraneCapKg(e.target.value === "" ? "" : Number(e.target.value))
                    clearFieldError("quickCrane", "nominalCapacityKg")
                  }}
                  placeholder="Ex: 100000"
                  className="mt-1.5 h-10 font-data"
                />
                <FieldError message={quickCraneErrors.nominalCapacityKg} />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuickCraneOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={quickCraneSaving}
                  className="bg-primary text-primary-foreground font-bold"
                >
                  {quickCraneSaving ? "Salvando..." : "Cadastrar e Selecionar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={quickTruckOpen}
          onOpenChange={(open) => {
            setQuickTruckOpen(open)
            if (!open) clearScopeErrors("quickTruck")
          }}
        >
          <DialogContent className="sm:max-w-md bg-card border-border text-card-foreground rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground font-heading">
                Cadastrar Caminhão de Apoio
              </DialogTitle>
            </DialogHeader>
            <form noValidate onSubmit={handleQuickCreateTruck} className="space-y-4 pt-2">
              <div>
                <Label className="text-xs text-foreground font-semibold">Modelo do Caminhão *</Label>
                <Input
                  value={quickTruckModel}
                  aria-invalid={!!quickTruckErrors.model}
                  onChange={(e) => {
                    setQuickTruckModel(e.target.value)
                    clearFieldError("quickTruck", "model")
                  }}
                  placeholder="Ex: Scania R450 6x4"
                  className="mt-1.5 h-10"
                  autoFocus
                />
                <FieldError message={quickTruckErrors.model} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-foreground font-semibold">Placa *</Label>
                  <Input
                    value={quickTruckPlate}
                    aria-invalid={!!quickTruckErrors.plate}
                    onChange={(e) => {
                      setQuickTruckPlate(e.target.value.toUpperCase())
                      clearFieldError("quickTruck", "plate")
                    }}
                    placeholder="ABC1D23"
                    className="mt-1.5 h-10 font-data uppercase"
                  />
                  <FieldError message={quickTruckErrors.plate} />
                </div>
                <div>
                  <Label className="text-xs text-foreground font-semibold">Ano *</Label>
                  <Input
                    type="number"
                    value={quickTruckYear}
                    aria-invalid={!!quickTruckErrors.manufactureYear}
                    onChange={(e) => {
                      setQuickTruckYear(e.target.value === "" ? "" : Number(e.target.value))
                      clearFieldError("quickTruck", "manufactureYear")
                    }}
                    placeholder="2024"
                    className="mt-1.5 h-10 font-data"
                  />
                  <FieldError message={quickTruckErrors.manufactureYear} />
                </div>
              </div>
              <div>
                <Label className="text-xs text-foreground font-semibold">Chassi (Opcional)</Label>
                <Input
                  value={quickTruckChassis}
                  aria-invalid={!!quickTruckErrors.chassis}
                  onChange={(e) => {
                    setQuickTruckChassis(e.target.value.toUpperCase())
                    clearFieldError("quickTruck", "chassis")
                  }}
                  placeholder="9BW..."
                  className="mt-1.5 h-10 font-data uppercase"
                />
                <FieldError message={quickTruckErrors.chassis} />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuickTruckOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={quickTruckSaving}
                  className="bg-primary text-primary-foreground font-bold"
                >
                  {quickTruckSaving ? "Salvando..." : "Cadastrar e Selecionar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

    <PrintEngineeringSheet
      planNumber={isNew ? "PR-NOVO" : (planNumber || 0)}
      revision={revision}
      status={status}
      customerName={customers.find((c) => c.id === customerId)?.name || ""}
      address={address}
      planDate={planDate}
      loadDesc={loadDesc}
      loadWeightKg={Number(loadWeightKg) || 0}
      grossWeightKg={liveGrossLoadKg}
      capacityAtRadiusKg={(officialCalculation || calculationPreview)?.loadCapacityKg || Number(loadCapacityKg) || 5000}
      utilizationRate={(officialCalculation || calculationPreview)?.utilizationRate || 0}
      safetyStatus={(officialCalculation || calculationPreview)?.safetyStatus || "OK"}
      craneModel={selectedCraneObj?.model}
      truckModel={trucks.find((t) => t.id === truckId)?.model}
      boomLengthM={Number(boomLengthM) || 15}
      operationRadiusM={Number(operationRadiusM) || 5}
      lengthM={lengthM}
      widthM={widthM}
      heightM={heightM}
      maxOutriggerReactionT={outriggerPhysics.maxReactionT}
      groundPressureTPerM2={outriggerPhysics.groundPressureTPerM2}
      soilCapacityTPerM2={outriggerPhysics.soilCapacityTPerM2}
      criticalPadLabel={outriggerPhysics.criticalPadLabel}
      matShortLabel={outriggerPhysics.matShortLabel}
      matAreaM2={outriggerPhysics.matAreaM2}
      soilStatus={outriggerPhysics.status}
      windSpeedMs={windSpeedMs}
      artNumber={artNumber}
      outriggerReactions={{
        rDE: outriggerPhysics.rDE,
        rDD: outriggerPhysics.rDD,
        rTE: outriggerPhysics.rTE,
        rTD: outriggerPhysics.rTD,
        criticalPadCode: outriggerPhysics.criticalPadCode,
      }}
      cgOffsetPct={cgOffsetPct}
      clientApproverName={clientApproverName}
      engineerApproverName={engineerApproverName}
      approvalTimestamp={approvalTimestamp}
      riggingItems={selectedRigging.map((sr) => ({
        item: riggingCatalog.find((r) => r.id === sr.itemId),
        quantity: sr.quantity,
      }))}
      liftingDevices={selectedDevices.map((sd) => ({
        device: liftingDeviceCatalog.find((d) => d.id === sd.deviceId),
        quantity: sd.quantity,
      }))}
      attachments={attachments}
    />

    <Dialog open={homologDialogOpen} onOpenChange={setHomologDialogOpen}>
      <DialogContent className="bg-card border-border text-card-foreground max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="font-heading text-foreground text-base flex items-center gap-2">
            <PenTool className="size-4 text-emerald-600 dark:text-emerald-400" />
            Termo de Homologação Técnica &amp; Aceite do Cliente
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-xs">
            Registre a assinatura do Engenheiro Mecânico e do Representante do Cliente para emitir o selo SHA-256 na Folha 01 do PDF ABNT.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirmHomologation} className="space-y-4 pt-2">
          <div>
            <Label className="text-xs font-semibold text-foreground">
              Engenheiro Mecânico Responsável *
            </Label>
            <Input
              value={engineerApproverName}
              onChange={(e) => setEngineerApproverName(e.target.value)}
              placeholder="Eng. Lucas Silva"
              required
              className="mt-1.5 h-10 rounded-xl"
            />
          </div>

          <div>
            <Label className="text-xs font-semibold text-foreground">
              Representante do Cliente / Fiscal SMS *
            </Label>
            <Input
              value={clientApproverName}
              onChange={(e) => setClientApproverName(e.target.value)}
              placeholder="Ex: Eng. Roberto Mendes (Kaefer / Petrobras)"
              required
              className="mt-1.5 h-10 rounded-xl"
            />
          </div>

          <div>
            <Label className="text-xs font-semibold text-foreground">
              Nº da ART CREA Vinculada
            </Label>
            <Input
              value={artNumber}
              onChange={(e) => setArtNumber(e.target.value)}
              placeholder="1720264496217"
              className="mt-1.5 h-10 font-data rounded-xl"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setHomologDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer"
            >
              <CheckCircle2 className="size-3.5 mr-1.5" />
              Assinar Digitalmente &amp; Homologar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <React.Suspense fallback={null}>
      {comparatorOpen && (
        <CraneComparatorDialog
          open={comparatorOpen}
          onOpenChange={setComparatorOpen}
          cranes={cranes}
          selectedCraneId={craneId}
          onSelectCrane={(newId, estCap) => {
            setAutoSyncChart(false)
            handleSelectCraneFromComparator(newId, estCap)
          }}
          grossLoadKg={liveGrossLoadKg}
          operationRadiusM={Number(operationRadiusM) || 5.0}
        />
      )}

      {aiCopilotOpen && (
        <EngineeringAICopilotDialog
          open={aiCopilotOpen}
          onOpenChange={setAiCopilotOpen}
          planNumber={isNew ? "PR-NOVO" : (planNumber || 0)}
          revision={revision}
          customerName={customers.find((c) => c.id === customerId)?.name || ""}
          address={address}
          loadDesc={loadDesc}
          loadWeightKg={Number(loadWeightKg) || 0}
          grossWeightKg={liveGrossLoadKg}
          craneModel={selectedCraneObj?.model || "Guindaste All-Terrain"}
          boomLengthM={Number(boomLengthM) || 15.0}
          operationRadiusM={Number(operationRadiusM) || 5.0}
          capacityAtRadiusKg={(officialCalculation || calculationPreview)?.loadCapacityKg || Number(loadCapacityKg) || 5000}
          utilizationRate={(officialCalculation || calculationPreview)?.utilizationRate || 0}
          safetyStatus={(officialCalculation || calculationPreview)?.safetyStatus || "OK"}
          windSpeedMs={windSpeedMs}
          onApplyArtData={handleApplyArtData}
        />
      )}

      {auditDrawerOpen && (
        <AuditTimelineDrawer
          open={auditDrawerOpen}
          onOpenChange={setAuditDrawerOpen}
          planNumber={isNew ? "PR-NOVO" : (planNumber || 0)}
          revision={revision}
          artNumber={artNumber}
          clientName={customers.find((c) => c.id === customerId)?.name || "Kaefer Rip Serviços Industriais"}
          utilizationRate={(officialCalculation || calculationPreview)?.utilizationRate || 46.2}
          safetyStatus={(officialCalculation || calculationPreview)?.safetyStatus || "OK"}
        />
      )}

    {calculationBasisOpen && (
    <CalculationBasisModal
      open={calculationBasisOpen}
      onOpenChange={setCalculationBasisOpen}
      calculation={officialCalculation || calculationPreview}
      loadWeightKg={Number(loadWeightKg) || 0}
      riggingWeightKg={selectedRigging.reduce((acc, sr) => {
        const it = riggingCatalog.find((r) => r.id === sr.itemId)
        return acc + (it?.weightKg || 0) * sr.quantity
      }, 0)}
      liftingDeviceWeightKg={selectedDevices.reduce((acc, sd) => {
        const it = liftingDeviceCatalog.find((d) => d.id === sd.deviceId)
        return acc + (it?.weightKg || 0) * sd.quantity
      }, 0)}
      craneModel={cranes.find((c) => c.id === craneId)?.model}
      boomLengthM={Number(boomLengthM) || 15.0}
      operationRadiusM={Number(operationRadiusM) || 5.0}
      loadCapacityKg={Number(loadCapacityKg) || 5000}
      initialTopic={calculationBasisTopic}
    />
    )}
    </React.Suspense>
  </>
  )
}
