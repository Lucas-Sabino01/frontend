import * as React from "react"
import { useLocation, useNavigate } from "react-router"
import {
  Anchor,
  Box,
  Construction,
  Download,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  Users,
  X,
} from "lucide-react"
import {
  craneService,
  customerService,
  liftingDeviceService,
  riggingItemService,
  truckService,
} from "@/services/catalogService"
import {
  formatCnpj,
  formatKg,
  formatPlate,
  formatTonnes,
  maskCnpj,
  normalizePlate,
  todayISO,
} from "@/lib/format"
import { DeleteConfirmationDialog } from "@/components/common/DeleteConfirmationDialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { usePermission } from "@/store/authStore"
import type {
  Crane,
  Customer,
  LiftingDevice,
  RiggingItem,
  Truck as TruckType,
} from "@/types/liftcore"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  craneSchema,
  customerSchema,
  liftingDeviceSchema,
  riggingItemSchema,
  truckSchema,
} from "@/lib/validation"
import { useValidationStore } from "@/store/validationStore"
import { FieldError } from "@/components/common/FieldError"

type TabKey = "clientes" | "guindastes" | "caminhoes" | "acessorios" | "dispositivos"

const tabConfig: Record<TabKey, { label: string; icon: React.ElementType; title: string; subtitle: string }> = {
  clientes: {
    label: "Clientes",
    icon: Users,
    title: "Cadastro de Clientes & Contratantes",
    subtitle: "Empresas e pessoas jurídicas contratantes dos planos de içamento.",
  },
  guindastes: {
    label: "Guindastes",
    icon: Construction,
    title: "Frota de Guindastes",
    subtitle: "Equipamentos de guindar com capacidades nominais e tabelas de carga.",
  },
  caminhoes: {
    label: "Caminhões",
    icon: Truck,
    title: "Frota de Veículos de Apoio",
    subtitle: "Caminhões operacionais com rastreamento por placa, VIN e ano.",
  },
  acessorios: {
    label: "Acessórios",
    icon: Anchor,
    title: "Acessórios & Itens de Rigging",
    subtitle: "Cabos de aço, manilhas, cintas têxteis e lingadas conforme NBR 15637.",
  },
  dispositivos: {
    label: "Dispositivos",
    icon: Box,
    title: "Dispositivos Especiais & Balancins",
    subtitle: "Balancins de carga e quadros modulares com referências a projetos CAD.",
  },
}

export function CatalogHubPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const canWrite = usePermission("catalog:write")

  const activeTab: TabKey = React.useMemo(() => {
    if (location.pathname.includes("/guindastes")) return "guindastes"
    if (location.pathname.includes("/caminhoes")) return "caminhoes"
    if (location.pathname.includes("/acessorios")) return "acessorios"
    if (location.pathname.includes("/dispositivos")) return "dispositivos"
    return "clientes"
  }, [location.pathname])

  const [customers, setCustomers] = React.useState<Customer[]>([])
  const [cranes, setCranes] = React.useState<Crane[]>([])
  const [trucks, setTrucks] = React.useState<TruckType[]>([])
  const [riggingItems, setRiggingItems] = React.useState<RiggingItem[]>([])
  const [liftingDevices, setLiftingDevices] = React.useState<LiftingDevice[]>([])

  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")

  const [modalOpen, setModalOpen] = React.useState(false)
  const [editingId, setEditingId] = React.useState<number | null>(null)

  const catalogErrors = useValidationStore((s) => s.errors.catalog)
  const validateForm = useValidationStore((s) => s.validate)
  const clearFieldError = useValidationStore((s) => s.clearField)
  const clearScopeErrors = useValidationStore((s) => s.clearScope)

  const [custName, setCustName] = React.useState("")
  const [custCnpj, setCustCnpj] = React.useState("")

  const [craneModel, setCraneModel] = React.useState("")
  const [craneCapKg, setCraneCapKg] = React.useState<number | "">(45000)

  const [truckModel, setTruckModel] = React.useState("")
  const [truckChassis, setTruckChassis] = React.useState("")
  const [truckPlate, setTruckPlate] = React.useState("")
  const [truckYear, setTruckYear] = React.useState<number | "">(2022)

  const [riggingDesc, setRiggingDesc] = React.useState("")
  const [riggingWeight, setRiggingWeight] = React.useState<number | "">(15)
  const [riggingCap, setRiggingCap] = React.useState<number | "">(6000)

  const [devDesc, setDevDesc] = React.useState("")
  const [devDwg, setDevDwg] = React.useState("")
  const [devWeight, setDevWeight] = React.useState<number | "">(250)

  const [deleteDialog, setDeleteDialog] = React.useState<{
    open: boolean
    id: number | null
    name: string
    conflict: string | null
  }>({ open: false, id: null, name: "", conflict: null })

  const loadData = React.useCallback(async () => {
    setLoading(true)
    try {
      const [allCust, allCranes, allTrucks, allRigging, allDevices] = await Promise.all([
        customerService.list(),
        craneService.list(),
        truckService.list(),
        riggingItemService.list(),
        liftingDeviceService.list(),
      ])
      setCustomers(allCust)
      setCranes(allCranes)
      setTrucks(allTrucks)
      setRiggingItems(allRigging)
      setLiftingDevices(allDevices)
    } catch {
      toast.error("Erro ao carregar dados do catálogo.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const handleTabChange = (key: TabKey) => {
    navigate(`/cadastros/${key}`)
    setSearch("")
  }

  const openCreateModal = () => {
    clearScopeErrors("catalog")
    setEditingId(null)
    setCustName("")
    setCustCnpj("")
    setCraneModel("")
    setCraneCapKg(45000)
    setTruckModel("")
    setTruckChassis("")
    setTruckPlate("")
    setTruckYear(2022)
    setRiggingDesc("")
    setRiggingWeight(15)
    setRiggingCap(6000)
    setDevDesc("")
    setDevDwg("")
    setDevWeight(250)
    setModalOpen(true)
  }

  const openEditModal = (item: Customer | Crane | TruckType | RiggingItem | LiftingDevice) => {
    clearScopeErrors("catalog")
    setEditingId(item.id)
    if (activeTab === "clientes") {
      const c = item as Customer
      setCustName(c.name)
      setCustCnpj(c.cnpj || "")
    } else if (activeTab === "guindastes") {
      const cr = item as Crane
      setCraneModel(cr.model)
      setCraneCapKg(cr.nominalCapacityKg)
    } else if (activeTab === "caminhoes") {
      const t = item as TruckType
      setTruckModel(t.model)
      setTruckChassis(t.chassis)
      setTruckPlate(t.plate)
      setTruckYear(t.manufactureYear)
    } else if (activeTab === "acessorios") {
      const r = item as RiggingItem
      setRiggingDesc(r.description)
      setRiggingWeight(r.unitWeightKg)
      setRiggingCap(r.capacityKg)
    } else if (activeTab === "dispositivos") {
      const d = item as LiftingDevice
      setDevDesc(d.description)
      setDevDwg(d.drawingReference || "")
      setDevWeight(d.unitWeightKg)
    }
    setModalOpen(true)
  }

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (activeTab === "clientes") {
        const check = validateForm("catalog", customerSchema, {
          name: custName,
          cnpj: custCnpj || undefined,
        })
        if (!check.success || !check.data) {
          toast.error(check.firstError || "Corrija os campos destacados do cliente.")
          return
        }
        const payload = { name: check.data.name, cnpj: check.data.cnpj || null }
        if (editingId) await customerService.update(editingId, payload)
        else await customerService.create(payload)
      } else if (activeTab === "guindastes") {
        const check = validateForm("catalog", craneSchema, {
          model: craneModel,
          nominalCapacityKg: craneCapKg === "" ? Number.NaN : Number(craneCapKg),
        })
        if (!check.success || !check.data) {
          toast.error(check.firstError || "Corrija os campos destacados do guindaste.")
          return
        }
        const payload = {
          model: check.data.model,
          nominalCapacityKg: check.data.nominalCapacityKg,
        }
        if (editingId) await craneService.update(editingId, payload)
        else await craneService.create(payload)
      } else if (activeTab === "caminhoes") {
        const check = validateForm("catalog", truckSchema, {
          model: truckModel,
          chassis: truckChassis.toUpperCase(),
          plate: normalizePlate(truckPlate),
          manufactureYear: truckYear === "" ? Number.NaN : Number(truckYear),
        })
        if (!check.success || !check.data) {
          toast.error(check.firstError || "Corrija os campos destacados do veículo.")
          return
        }
        const payload = {
          model: check.data.model,
          chassis: check.data.chassis.toUpperCase(),
          plate: check.data.plate,
          manufactureYear: check.data.manufactureYear,
        }
        if (editingId) await truckService.update(editingId, payload)
        else await truckService.create(payload)
      } else if (activeTab === "acessorios") {
        const check = validateForm("catalog", riggingItemSchema, {
          description: riggingDesc,
          unitWeightKg: riggingWeight === "" ? Number.NaN : Number(riggingWeight),
          capacityKg: riggingCap === "" ? Number.NaN : Number(riggingCap),
        })
        if (!check.success || !check.data) {
          toast.error(check.firstError || "Corrija os campos destacados do acessório.")
          return
        }
        const payload = {
          description: check.data.description,
          unitWeightKg: check.data.unitWeightKg,
          capacityKg: check.data.capacityKg,
        }
        if (editingId) await riggingItemService.update(editingId, payload)
        else await riggingItemService.create(payload)
      } else if (activeTab === "dispositivos") {
        const check = validateForm("catalog", liftingDeviceSchema, {
          description: devDesc,
          drawingReference: devDwg || undefined,
          unitWeightKg: devWeight === "" ? Number.NaN : Number(devWeight),
        })
        if (!check.success || !check.data) {
          toast.error(check.firstError || "Corrija os campos destacados do dispositivo.")
          return
        }
        const payload = {
          description: check.data.description,
          drawingReference: check.data.drawingReference || null,
          unitWeightKg: check.data.unitWeightKg,
        }
        if (editingId) await liftingDeviceService.update(editingId, payload)
        else await liftingDeviceService.create(payload)
      }

      toast.success(editingId ? "Registro atualizado com sucesso!" : "Registro cadastrado com sucesso!")
      setModalOpen(false)
      loadData()
    } catch {
      toast.error("Erro ao salvar dados no catálogo.")
    }
  }

  const handleDeleteItem = async () => {
    if (!deleteDialog.id) return
    try {
      if (activeTab === "clientes") await customerService.delete(deleteDialog.id)
      if (activeTab === "guindastes") await craneService.delete(deleteDialog.id)
      if (activeTab === "caminhoes") await truckService.delete(deleteDialog.id)
      if (activeTab === "acessorios") await riggingItemService.delete(deleteDialog.id)
      if (activeTab === "dispositivos") await liftingDeviceService.delete(deleteDialog.id)

      toast.success("Item excluído com sucesso.")
      loadData()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } }
      if (axiosErr.response?.status === 409) {
        setDeleteDialog((prev) => ({
          ...prev,
          conflict:
            axiosErr.response?.data?.message ||
            "Este item está vinculado a Planos de Rigging existentes e não pode ser excluído.",
        }))
        return
      }
      toast.error("Não foi possível excluir o item.")
    }
  }

  const handleExportCSV = () => {
    let csvContent = ""
    const filename = `liftcore_${activeTab}_${todayISO()}.csv`

    if (activeTab === "clientes") {
      csvContent =
        "ID,Nome / Razao Social,CNPJ,Cadastrado Em\n" +
        customers
          .map((c) => `"${c.id}","${c.name.replace(/"/g, '""')}","${c.cnpj || ""}","${c.createdAt || ""}"`)
          .join("\n")
    } else if (activeTab === "guindastes") {
      csvContent =
        "ID,Modelo,Capacidade Nominal (kg),Capacidade (t)\n" +
        cranes
          .map(
            (cr) =>
              `"${cr.id}","${cr.model.replace(/"/g, '""')}","${cr.nominalCapacityKg}","${cr.nominalCapacityKg / 1000}"`
          )
          .join("\n")
    } else if (activeTab === "caminhoes") {
      csvContent =
        "ID,Modelo,Placa,Chassi,Ano\n" +
        trucks
          .map(
            (t) =>
              `"${t.id}","${t.model.replace(/"/g, '""')}","${t.plate}","${t.chassis}","${t.manufactureYear}"`
          )
          .join("\n")
    } else if (activeTab === "acessorios") {
      csvContent =
        "ID,Descricao,Peso Unitario (kg),Capacidade (kg)\n" +
        riggingItems
          .map(
            (r) =>
              `"${r.id}","${r.description.replace(/"/g, '""')}","${r.unitWeightKg}","${r.capacityKg}"`
          )
          .join("\n")
    } else if (activeTab === "dispositivos") {
      csvContent =
        "ID,Descricao,Ref Desenho CAD,Peso Unitario (kg)\n" +
        liftingDevices
          .map(
            (d) =>
              `"${d.id}","${d.description.replace(/"/g, '""')}","${d.drawingReference || ""}","${d.unitWeightKg}"`
          )
          .join("\n")
    }

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(`Exportação de ${tabConfig[activeTab].label} gerada com sucesso.`)
  }

  const filteredCustomers = React.useMemo(() => {
    const term = search.toLowerCase().trim()
    return customers.filter(
      (c) => !term || c.name.toLowerCase().includes(term) || (c.cnpj && c.cnpj.includes(term))
    )
  }, [customers, search])

  const filteredCranes = React.useMemo(() => {
    const term = search.toLowerCase().trim()
    return cranes.filter((cr) => !term || cr.model.toLowerCase().includes(term))
  }, [cranes, search])

  const filteredTrucks = React.useMemo(() => {
    const term = search.toLowerCase().trim()
    return trucks.filter(
      (t) =>
        !term ||
        t.model.toLowerCase().includes(term) ||
        t.plate.toLowerCase().includes(term) ||
        t.chassis.toLowerCase().includes(term)
    )
  }, [trucks, search])

  const filteredRiggingItems = React.useMemo(() => {
    const term = search.toLowerCase().trim()
    return riggingItems.filter((r) => !term || r.description.toLowerCase().includes(term))
  }, [riggingItems, search])

  const filteredLiftingDevices = React.useMemo(() => {
    const term = search.toLowerCase().trim()
    return liftingDevices.filter(
      (d) =>
        !term ||
        d.description.toLowerCase().includes(term) ||
        (d.drawingReference && d.drawingReference.toLowerCase().includes(term))
    )
  }, [liftingDevices, search])

  const counts: Record<TabKey, number> = {
    clientes: customers.length,
    guindastes: cranes.length,
    caminhoes: trucks.length,
    acessorios: riggingItems.length,
    dispositivos: liftingDevices.length,
  }

  const ActiveIcon = tabConfig[activeTab].icon

  return (
    <div className="space-y-7 max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
              <ActiveIcon className="size-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                  {tabConfig[activeTab].title}
                </h1>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-mono font-bold text-muted-foreground border border-border">
                  CATÁLOGO OPERACIONAL
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tabConfig[activeTab].subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="border-border bg-card hover:bg-muted text-foreground text-xs h-9 px-3.5 rounded-xl shadow-xs transition-all"
            title="Exportar dados da tabela em formato CSV"
          >
            <Download className="size-3.5 mr-1.5 text-primary" />
            <span className="hidden sm:inline">Exportar Planilha</span>
            <span className="sm:hidden">CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="border-border bg-card hover:bg-muted text-foreground text-xs h-9 px-3.5 rounded-xl shadow-xs transition-all"
          >
            <RefreshCw className={cn("size-3.5 mr-1.5 text-muted-foreground", loading && "animate-spin text-primary")} />
            Sincronizar
          </Button>

          {canWrite && (
            <Button
              size="sm"
              onClick={openCreateModal}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs h-9 px-4 rounded-xl shadow-xs transition-all"
            >
              <Plus className="size-4 mr-1.5" />
              Novo Registro
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-muted/60 border border-border rounded-2xl">
        {(Object.keys(tabConfig) as TabKey[]).map((key) => {
          const cfg = tabConfig[key]
          const Icon = cfg.icon
          const isActive = activeTab === key
          const count = counts[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                isActive
                  ? "bg-card text-foreground shadow-xs border border-primary/30 font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className={cn("size-4", isActive ? "text-primary" : "text-muted-foreground")} />
              <span>{cfg.label}</span>
              <span
                className={cn(
                  "text-[10px] font-mono px-2 py-0.5 rounded-full font-bold",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "bg-muted text-muted-foreground border border-border"
                )}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border shadow-xs">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Pesquisar em ${tabConfig[activeTab].label.toLowerCase()}...`}
            className="pl-10 pr-9 bg-background border-input focus:border-primary text-xs text-foreground placeholder:text-muted-foreground rounded-xl h-10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="text-xs font-mono text-muted-foreground px-2">
          Exibindo{" "}
          <span className="text-primary font-bold font-data">
            {activeTab === "clientes"
              ? filteredCustomers.length
              : activeTab === "guindastes"
              ? filteredCranes.length
              : activeTab === "caminhoes"
              ? filteredTrucks.length
              : activeTab === "acessorios"
              ? filteredRiggingItems.length
              : filteredLiftingDevices.length}
          </span>{" "}
          registro(s)
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === "clientes" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] font-mono uppercase font-semibold text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-5 py-3.5">Razão Social / Nome</th>
                  <th className="px-4 py-3.5">CNPJ</th>
                  <th className="px-4 py-3.5">Data de Cadastro</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center">
                        <Users className="size-8 text-muted-foreground/60 mb-2" />
                        <p className="font-semibold text-foreground">Nenhum cliente encontrado</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Cadastre contratantes para associar aos planos de rigging.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-foreground text-sm">
                        {c.name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-muted-foreground font-data">
                        {formatCnpj(c.cnpj)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground font-mono">
                        {c.createdAt?.slice(0, 10) || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5">
                        {canWrite && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditModal(c)}
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg size-8"
                              title="Editar cliente"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setDeleteDialog({ open: true, id: c.id, name: c.name, conflict: null })
                              }
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg size-8"
                              title="Excluir cliente"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "guindastes" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] font-mono uppercase font-semibold text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-5 py-3.5">Modelo do Guindaste</th>
                  <th className="px-4 py-3.5 text-right">Capacidade Nominal (kg)</th>
                  <th className="px-4 py-3.5 text-right">Capacidade em Toneladas</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCranes.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center">
                        <Construction className="size-8 text-muted-foreground/60 mb-2" />
                        <p className="font-semibold text-foreground">Nenhum guindaste cadastrado</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Adicione modelos de guindaste para compor a frota operacional.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCranes.map((cr) => (
                    <tr key={cr.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-foreground text-sm">
                        {cr.model}
                      </td>
                      <td className="px-4 py-3.5 text-right font-data font-bold text-primary text-sm">
                        {formatKg(cr.nominalCapacityKg)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-data font-semibold text-foreground/80">
                        {formatTonnes(cr.nominalCapacityKg)}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5">
                        {canWrite && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditModal(cr)}
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg size-8"
                              title="Editar guindaste"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setDeleteDialog({ open: true, id: cr.id, name: cr.model, conflict: null })
                              }
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg size-8"
                              title="Excluir guindaste"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "caminhoes" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] font-mono uppercase font-semibold text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-5 py-3.5">Modelo do Caminhão</th>
                  <th className="px-4 py-3.5">Placa Oficial</th>
                  <th className="px-4 py-3.5">Chassi (VIN)</th>
                  <th className="px-4 py-3.5 text-right">Ano</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTrucks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center">
                        <Truck className="size-8 text-muted-foreground/60 mb-2" />
                        <p className="font-semibold text-foreground">Nenhum caminhão cadastrado</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Cadastre os veículos de suporte da frota Ribas.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTrucks.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-foreground text-sm">{t.model}</td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/50 dark:border-sky-500/30 dark:text-sky-400 font-mono font-bold text-xs tracking-wider">
                          {formatPlate(t.plate)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">{t.chassis}</td>
                      <td className="px-4 py-3.5 text-right font-data font-bold text-foreground">
                        {t.manufactureYear}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5">
                        {canWrite && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditModal(t)}
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg size-8"
                              title="Editar caminhão"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setDeleteDialog({
                                  open: true,
                                  id: t.id,
                                  name: `${t.model} (${t.plate})`,
                                  conflict: null,
                                })
                              }
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg size-8"
                              title="Excluir caminhão"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "acessorios" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] font-mono uppercase font-semibold text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-5 py-3.5">Descrição do Acessório</th>
                  <th className="px-4 py-3.5 text-right">Peso Unitário</th>
                  <th className="px-4 py-3.5 text-right">Capacidade de Carga (WLL)</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRiggingItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center">
                        <Anchor className="size-8 text-muted-foreground/60 mb-2" />
                        <p className="font-semibold text-foreground">Nenhum acessório cadastrado</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Adicione manilhas, cabos e cintas com suas capacidades nominais.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRiggingItems.map((r) => (
                    <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-foreground text-sm">
                        {r.description}
                      </td>
                      <td className="px-4 py-3.5 text-right font-data font-semibold text-foreground/80">
                        {formatKg(r.unitWeightKg)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-data text-primary font-bold text-sm">
                        {formatKg(r.capacityKg)}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5">
                        {canWrite && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditModal(r)}
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg size-8"
                              title="Editar acessório"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setDeleteDialog({
                                  open: true,
                                  id: r.id,
                                  name: r.description,
                                  conflict: null,
                                })
                              }
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg size-8"
                              title="Excluir acessório"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === "dispositivos" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] font-mono uppercase font-semibold text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-5 py-3.5">Descrição do Dispositivo / Balancim</th>
                  <th className="px-4 py-3.5">Ref. Desenho CAD (SolidWorks)</th>
                  <th className="px-4 py-3.5 text-right">Peso Unitário</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLiftingDevices.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center">
                        <Box className="size-8 text-muted-foreground/60 mb-2" />
                        <p className="font-semibold text-foreground">Nenhum dispositivo encontrado</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Cadastre balancins estruturais com seus pesos próprios e desenhos técnicos.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLiftingDevices.map((d) => (
                    <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-foreground text-sm">
                        {d.description}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-sky-600 dark:text-sky-400 font-bold">
                        {d.drawingReference || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-data font-semibold text-primary text-sm">
                        {formatKg(d.unitWeightKg)}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5">
                        {canWrite && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditModal(d)}
                              className="text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg size-8"
                              title="Editar dispositivo"
                            >
                              <Edit2 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() =>
                                setDeleteDialog({
                                  open: true,
                                  id: d.id,
                                  name: d.description,
                                  conflict: null,
                                })
                              }
                              className="text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg size-8"
                              title="Excluir dispositivo"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Sheet
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) clearScopeErrors("catalog")
        }}
      >
        <SheetContent side="right" className="sm:max-w-md bg-card border-border text-foreground shadow-2xl p-6">
          <SheetHeader className="border-b border-border pb-4 px-0 pt-0">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0">
                <ActiveIcon className="size-4.5" />
              </div>
              <div>
                <SheetTitle className="text-lg font-heading font-bold text-foreground">
                  {editingId ? "Editar Registro" : `Novo ${tabConfig[activeTab].label.slice(0, -1)}`}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                  Validação normativa automática (Zod + Zustand).
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <form noValidate onSubmit={handleSaveItem} className="space-y-5 py-6">
            {activeTab === "clientes" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Nome / Razão Social *</Label>
                  <Input
                    value={custName}
                    aria-invalid={!!catalogErrors.name}
                    onChange={(e) => {
                      setCustName(e.target.value)
                      clearFieldError("catalog", "name")
                    }}
                    placeholder="Ex: Kaefer Rip Serviços Industriais"
                    className="bg-background border-input focus:border-primary text-xs text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.name} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">CNPJ (Opcional)</Label>
                  <Input
                    value={custCnpj}
                    aria-invalid={!!catalogErrors.cnpj}
                    onChange={(e) => {
                      setCustCnpj(maskCnpj(e.target.value))
                      clearFieldError("catalog", "cnpj")
                    }}
                    placeholder="00.000.000/0000-00"
                    className="bg-background border-input focus:border-primary text-xs font-data text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.cnpj} />
                </div>
              </>
            )}

            {activeTab === "guindastes" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Modelo do Guindaste *</Label>
                  <Input
                    value={craneModel}
                    aria-invalid={!!catalogErrors.model}
                    onChange={(e) => {
                      setCraneModel(e.target.value)
                      clearFieldError("catalog", "model")
                    }}
                    placeholder="Ex: Palfinger MD 45.007"
                    className="bg-background border-input focus:border-primary text-xs text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.model} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Capacidade Nominal (kg) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={craneCapKg}
                    aria-invalid={!!catalogErrors.nominalCapacityKg}
                    onChange={(e) => {
                      setCraneCapKg(e.target.value === "" ? "" : Number(e.target.value))
                      clearFieldError("catalog", "nominalCapacityKg")
                    }}
                    placeholder="Ex: 45000"
                    className="bg-background border-input focus:border-primary text-xs font-data font-bold text-primary rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.nominalCapacityKg} />
                  <div className="text-[11px] text-muted-foreground font-data">
                    Equivalente a:{" "}
                    <span className="text-foreground font-bold">
                      {formatTonnes(Number(craneCapKg) || 0)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeTab === "caminhoes" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Modelo do Veículo *</Label>
                  <Input
                    value={truckModel}
                    aria-invalid={!!catalogErrors.model}
                    onChange={(e) => {
                      setTruckModel(e.target.value)
                      clearFieldError("catalog", "model")
                    }}
                    placeholder="Ex: Volvo/VM 270 6X2R"
                    className="bg-background border-input focus:border-primary text-xs text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.model} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Placa (Mercosul ou antiga) *</Label>
                  <Input
                    value={truckPlate}
                    aria-invalid={!!catalogErrors.plate}
                    onChange={(e) => {
                      setTruckPlate(e.target.value.toUpperCase())
                      clearFieldError("catalog", "plate")
                    }}
                    placeholder="Ex: IUL8A16"
                    className="bg-background border-input focus:border-primary text-xs font-data uppercase tracking-wider text-sky-600 dark:text-sky-400 font-bold rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.plate} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Chassi (VIN) *</Label>
                  <Input
                    value={truckChassis}
                    aria-invalid={!!catalogErrors.chassis}
                    onChange={(e) => {
                      setTruckChassis(e.target.value.toUpperCase())
                      clearFieldError("catalog", "chassis")
                    }}
                    placeholder="Ex: 93KP0R1C7DE141594"
                    className="bg-background border-input focus:border-primary text-xs font-data uppercase text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.chassis} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Ano de Fabricação *</Label>
                  <Input
                    type="number"
                    value={truckYear}
                    aria-invalid={!!catalogErrors.manufactureYear}
                    onChange={(e) => {
                      setTruckYear(e.target.value === "" ? "" : Number(e.target.value))
                      clearFieldError("catalog", "manufactureYear")
                    }}
                    placeholder="Ex: 2023"
                    className="bg-background border-input focus:border-primary text-xs font-data text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.manufactureYear} />
                </div>
              </>
            )}

            {activeTab === "acessorios" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Descrição do Acessório *</Label>
                  <Input
                    value={riggingDesc}
                    aria-invalid={!!catalogErrors.description}
                    onChange={(e) => {
                      setRiggingDesc(e.target.value)
                      clearFieldError("catalog", "description")
                    }}
                    placeholder="Ex: Cinta plana 4m tubular dupla cap. 8t"
                    className="bg-background border-input focus:border-primary text-xs text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.description} />
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">Peso Unitário (kg) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={riggingWeight}
                      aria-invalid={!!catalogErrors.unitWeightKg}
                      onChange={(e) => {
                        setRiggingWeight(e.target.value === "" ? "" : Number(e.target.value))
                        clearFieldError("catalog", "unitWeightKg")
                      }}
                      placeholder="Ex: 15"
                      className="bg-background border-input focus:border-primary text-xs font-data text-foreground rounded-xl h-10"
                    />
                    <FieldError message={catalogErrors.unitWeightKg} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-foreground">Capacidade (kg) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={riggingCap}
                      aria-invalid={!!catalogErrors.capacityKg}
                      onChange={(e) => {
                        setRiggingCap(e.target.value === "" ? "" : Number(e.target.value))
                        clearFieldError("catalog", "capacityKg")
                      }}
                      placeholder="Ex: 8000"
                      className="bg-background border-input focus:border-primary text-xs font-data font-bold text-primary rounded-xl h-10"
                    />
                    <FieldError message={catalogErrors.capacityKg} />
                  </div>
                </div>
              </>
            )}

            {activeTab === "dispositivos" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Descrição do Dispositivo *</Label>
                  <Input
                    value={devDesc}
                    aria-invalid={!!catalogErrors.description}
                    onChange={(e) => {
                      setDevDesc(e.target.value)
                      clearFieldError("catalog", "description")
                    }}
                    placeholder="Ex: Balancim Modular Regulável 5m"
                    className="bg-background border-input focus:border-primary text-xs text-foreground rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.description} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Ref. Desenho CAD (SolidWorks)</Label>
                  <Input
                    value={devDwg}
                    aria-invalid={!!catalogErrors.drawingReference}
                    onChange={(e) => {
                      setDevDwg(e.target.value)
                      clearFieldError("catalog", "drawingReference")
                    }}
                    placeholder="Ex: DWG-BAL-5000-REV2"
                    className="bg-background border-input focus:border-primary text-xs font-mono text-sky-600 dark:text-sky-400 rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.drawingReference} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">Peso Unitário (kg) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={devWeight}
                    aria-invalid={!!catalogErrors.unitWeightKg}
                    onChange={(e) => {
                      setDevWeight(e.target.value === "" ? "" : Number(e.target.value))
                      clearFieldError("catalog", "unitWeightKg")
                    }}
                    placeholder="Ex: 250"
                    className="bg-background border-input focus:border-primary text-xs font-data font-bold text-primary rounded-xl h-10"
                  />
                  <FieldError message={catalogErrors.unitWeightKg} />
                </div>
              </>
            )}

            <SheetFooter className="mt-6 flex flex-row justify-end gap-2.5 pt-5 border-t border-border px-0 pb-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="border-border bg-card hover:bg-muted text-foreground text-xs rounded-xl h-10 px-4"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs rounded-xl h-10 px-5 shadow-xs"
              >
                Salvar Registro
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <DeleteConfirmationDialog
        open={deleteDialog.open}
        onOpenChange={(op) => setDeleteDialog((prev) => ({ ...prev, open: op }))}
        title="Excluir Registro de Catálogo"
        description="Tem certeza de que deseja excluir este item do catálogo? Esta ação não pode ser desfeita."
        itemName={deleteDialog.name}
        conflictMessage={deleteDialog.conflict}
        onConfirm={handleDeleteItem}
      />
    </div>
  )
}
