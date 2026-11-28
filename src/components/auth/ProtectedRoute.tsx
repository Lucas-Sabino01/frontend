import * as React from "react"
import { Navigate, Outlet, useLocation } from "react-router"
import { useAuthStore } from "@/store/authStore"
import { authService } from "@/services/authService"
import { Loader2, ShieldX } from "lucide-react"
import type { Role } from "@/types/liftcore"
import { Button } from "@/components/ui/button"

interface ProtectedRouteProps {
  allowedRoles?: Role[]
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { status, user, setSession, clearSession } = useAuthStore()
  const location = useLocation()

  React.useEffect(() => {
    if (status === "bootstrapping") {
      authService
        .refresh()
        .then((res) => {
          setSession(res)
        })
        .catch(() => {
          clearSession()
        })
    }
  }, [status, setSession, clearSession])

  if (status === "bootstrapping") {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-lg shadow-brand/20">
            <Loader2 className="size-6 animate-spin" />
          </div>
          <div className="text-center">
            <p className="font-heading text-lg font-bold tracking-wide">LIFTCORE</p>
            <p className="text-xs text-muted-foreground mt-0.5">Validando credenciais da sessão...</p>
          </div>
        </div>
      </div>
    )
  }

  if (status === "unauthenticated" || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = user.roles.some((r) => allowedRoles.includes(r))
    if (!hasRole) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
          <div className="rounded-full bg-red-500/10 p-4 border border-red-500/30 text-red-600 dark:text-red-400 mb-4">
            <ShieldX className="size-10" />
          </div>
          <h2 className="text-xl font-heading font-bold text-foreground">Acesso Restrito</h2>
          <p className="text-sm text-muted-foreground max-w-md mt-2">
            Seu perfil de acesso ({user.roles.join(", ")}) não possui privilégios para visualizar este recurso.
          </p>
          <Button
            variant="outline"
            className="mt-6 border-border bg-card hover:bg-muted text-foreground"
            onClick={() => window.history.back()}
          >
            Voltar à página anterior
          </Button>
        </div>
      )
    }
  }

  return <Outlet />
}
