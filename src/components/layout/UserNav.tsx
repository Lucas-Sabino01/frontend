import { LogOut, Shield, User } from "lucide-react"
import { useNavigate } from "react-router"
import { authService } from "@/services/authService"
import { useAuthStore, useCurrentUser } from "@/store/authStore"
import { primaryRole } from "@/lib/rbac"
import { ROLE_META } from "@/lib/domain"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"

export function UserNav() {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const clearSession = useAuthStore((s) => s.clearSession)

  const role = primaryRole(user?.roles)
  const roleMeta = role ? ROLE_META[role] : null

  const handleLogout = async () => {
    try {
      await authService.logout()
    } finally {
      clearSession()
      toast.info("Sessão finalizada.")
      navigate("/login")
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="flex items-center gap-2.5 px-2 hover:bg-muted rounded-xl text-left h-10 transition-all cursor-pointer"
          />
        }
      >
        <div className="flex size-8.5 items-center justify-center rounded-xl bg-muted text-foreground border border-border shadow-xs">
          <User className="size-4" />
        </div>
        <div className="hidden md:block text-left">
          <p className="text-xs font-bold text-foreground leading-none">
            {user?.name || "Operador"}
          </p>
          <p className="text-[10px] text-muted-foreground font-mono leading-tight mt-1">
            {user?.email || "sessao@liftcore"}
          </p>
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 bg-popover border-border text-popover-foreground rounded-2xl shadow-2xl p-1.5">
        <DropdownMenuLabel className="font-normal text-xs text-muted-foreground px-3 py-2.5">
          <div className="font-bold text-foreground">{user?.name}</div>
          <div className="text-[11px] truncate text-muted-foreground font-mono">{user?.email}</div>
          {roleMeta && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[10px] font-bold border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <Shield className="size-3 text-amber-500" />
              <span>{roleMeta.label}</span>
            </div>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border my-1" />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="text-xs cursor-pointer focus:bg-muted rounded-xl px-3 py-2"
            onClick={() => toast.info(`Tenant: ${user?.tenantId || "default"}`)}
          >
            Informações do Tenant
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-border my-1" />
        <DropdownMenuItem
          className="text-xs cursor-pointer text-red-600 dark:text-red-400 focus:text-red-700 dark:focus:text-red-300 focus:bg-red-50 dark:focus:bg-red-950/50 rounded-xl px-3 py-2 font-medium"
          onClick={handleLogout}
        >
          <LogOut className="size-3.5 mr-2" />
          <span>Sair do Sistema</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
