import { useState } from "react"
import { useLocation } from "react-router"
import { Menu, PanelLeftClose, PanelLeftOpen, Pencil, RefreshCw } from "lucide-react"
import { useApiStatus } from "@/store/apiStatusStore"
import { useSidebarStore } from "@/store/sidebarStore"
import { useWorkspaceHeaderStore } from "@/store/workspaceHeaderStore"
import { testAndReconnectBackend } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Sidebar } from "./Sidebar"
import { UserNav } from "./UserNav"
import { ThemeToggle } from "./ThemeToggle"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const routeTitles: Record<string, string> = {
  "/": "Dashboard Operacional",
  "/planos": "Planos de Rigging",
  "/planos/novo": "Novo Plano de Rigging",
  "/cadastros": "Hub de Cadastros",
  "/cadastros/clientes": "Cadastro de Clientes",
  "/cadastros/guindastes": "Frota de Guindastes",
  "/cadastros/caminhoes": "Frota de Caminhões",
  "/cadastros/acessorios": "Itens de Rigging e Acessórios",
  "/cadastros/dispositivos": "Dispositivos de Içamento",
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [checkingBackend, setCheckingBackend] = useState(false)
  const location = useLocation()
  const { source } = useApiStatus()
  const { isOpen, toggleSidebar } = useSidebarStore()
  const { planTitle, requestFocusTitle } = useWorkspaceHeaderStore()

  const handleCheckConnection = async () => {
    setCheckingBackend(true)
    const connected = await testAndReconnectBackend()
    setCheckingBackend(false)
    if (connected) {
      toast.success("Backend Kotlin + PostgreSQL conectado na porta 8080!")
    } else {
      toast.info("Operando em Motor Local offline (verifique se o Docker na porta 8080 está ativo).")
    }
  }

  const isPlanWorkspace =
    location.pathname === "/planos/novo" ||
    (location.pathname.startsWith("/planos/") && location.pathname !== "/planos")

  const title = isPlanWorkspace
    ? planTitle.trim() || (location.pathname === "/planos/novo" ? "Novo Plano de Rigging" : "Workspace do Plano")
    : routeTitles[location.pathname] || "LiftCore"

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card/90 px-4 md:px-6 backdrop-blur-md transition-colors">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          className="md:hidden text-foreground hover:bg-muted"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu className="size-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden md:flex text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-xl"
          onClick={toggleSidebar}
          title={isOpen ? "Ocultar menu lateral (Ctrl+B)" : "Mostrar menu lateral (Ctrl+B)"}
          aria-label={isOpen ? "Ocultar menu lateral" : "Mostrar menu lateral"}
        >
          {isOpen ? (
            <PanelLeftClose className="size-5" />
          ) : (
            <PanelLeftOpen className="size-5 text-brand" />
          )}
        </Button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isPlanWorkspace ? (
              <button
                type="button"
                onClick={requestFocusTitle}
                title="Clique para editar o nome do Plano de Rigging"
                className="group flex items-center gap-1.5 font-heading text-base md:text-lg font-bold text-foreground tracking-tight hover:text-primary transition-colors cursor-pointer truncate max-w-[340px]"
              >
                <span className="truncate">{title}</span>
                <Pencil className="size-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
              </button>
            ) : (
              <h1 className="font-heading text-base md:text-lg font-bold text-foreground tracking-tight truncate">
                {title}
              </h1>
            )}
            {location.pathname.startsWith("/planos/") && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shrink-0">
                Estudo Ativo
              </span>
            )}
          </div>
          <p className="hidden md:block text-[11px] text-muted-foreground">
            Guindastes Ribas · Gestão e Cálculo Determinístico de Rigging
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleCheckConnection}
          disabled={checkingBackend}
          className={cn(
            "hidden sm:flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono border backdrop-blur-md transition-colors cursor-pointer hover:opacity-90",
            source === "backend"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shadow-sm shadow-emerald-500/10"
              : "border-border bg-muted/60 text-muted-foreground hover:border-amber-500/40 hover:text-foreground"
          )}
          title={
            source === "backend"
              ? "Servidor de cálculo Kotlin/Spring Boot conectado (clique para testar)"
              : "Operando via motor determinístico local offline (clique para tentar conectar ao Docker)"
          }
        >
          <span
            className={cn(
              "size-2 rounded-full",
              source === "backend" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
            )}
          />
          <span className="font-medium text-[11px]">
            {checkingBackend
              ? "Conectando..."
              : source === "backend"
              ? "Servidor Conectado"
              : "Motor Local"}
          </span>
          <RefreshCw className={cn("size-3 opacity-60", checkingBackend && "animate-spin")} />
        </button>

        <ThemeToggle />

        <UserNav />
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-sidebar border-sidebar-border">
          <SheetHeader className="sr-only">
            <SheetTitle>Navegação</SheetTitle>
          </SheetHeader>
          <Sidebar onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  )
}
