import { NavLink } from "react-router"
import {
  Anchor,
  Box,
  Construction,
  FileSpreadsheet,
  HardHat,
  LayoutDashboard,
  PanelLeftClose,
  Truck,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useSidebarStore } from "@/store/sidebarStore"
import { Button } from "@/components/ui/button"

interface SidebarProps {
  className?: string
  onNavigate?: () => void
}

const mainNavItems = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/planos",
    label: "Planos de Rigging",
    icon: FileSpreadsheet,
  },
]

const catalogNavItems = [
  {
    to: "/cadastros/clientes",
    label: "Clientes",
    icon: Users,
  },
  {
    to: "/cadastros/guindastes",
    label: "Guindastes",
    icon: Construction,
  },
  {
    to: "/cadastros/caminhoes",
    label: "Caminhões",
    icon: Truck,
  },
  {
    to: "/cadastros/acessorios",
    label: "Acessórios de Rigging",
    icon: Anchor,
  },
  {
    to: "/cadastros/dispositivos",
    label: "Dispositivos (Balancins)",
    icon: Box,
  },
]

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const { toggleSidebar } = useSidebarStore()

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-sidebar border-r border-sidebar-border text-sidebar-foreground w-64 select-none transition-colors",
        className
      )}
    >
      <div className="flex flex-col gap-1 p-4 border-b border-sidebar-border bg-sidebar">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500 text-zinc-950 font-black shadow-xs">
              <HardHat className="size-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-black text-sm text-sidebar-foreground tracking-wider">
                  LIFTCORE
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground font-mono tracking-tight uppercase">
                Engenharia de Rigging
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={toggleSidebar}
            title="Recolher menu lateral (Ctrl+B)"
            className="hidden md:flex text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-lg"
          >
            <PanelLeftClose className="size-4" />
          </Button>
        </div>

        <div className="mt-2 pt-2 border-t border-sidebar-border/60 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
          <span>GUINDASTES RIBAS</span>
          <span>WEG II</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 flex flex-col min-h-0">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Operação
          </p>
          {mainNavItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors",
                    isActive
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/30 shadow-xs"
                      : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
                  )
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
              </NavLink>
            )
          })}
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Catálogos Base
          </p>
          {catalogNavItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors",
                    isActive
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/30 shadow-xs"
                      : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
                  )
                }
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>

        <div className="mt-auto pt-6 border-t border-sidebar-border text-[10px] text-muted-foreground space-y-0.5 font-mono">
          <div className="flex justify-between">
            <span>NORMAS TÉCNICAS</span>
            <span>ABNT / ASME</span>
          </div>
          <p className="truncate">NBR 15637 · ASME B30.5</p>
        </div>
      </div>
    </aside>
  )
}
