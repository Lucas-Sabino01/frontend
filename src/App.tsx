import * as React from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { AppShell } from "@/components/layout/AppShell"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"

const LoginPage = React.lazy(() =>
  import("@/pages/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
)
const DashboardPage = React.lazy(() =>
  import("@/pages/dashboard/DashboardPage").then((m) => ({ default: m.DashboardPage }))
)
const PlansListPage = React.lazy(() =>
  import("@/pages/plans/PlansListPage").then((m) => ({ default: m.PlansListPage }))
)
const PlanWorkspacePage = React.lazy(() =>
  import("@/pages/plans/PlanWorkspacePage").then((m) => ({ default: m.PlanWorkspacePage }))
)
const CatalogHubPage = React.lazy(() =>
  import("@/pages/catalogs/CatalogHubPage").then((m) => ({ default: m.CatalogHubPage }))
)

function RouteFallback() {
  return (
    <div className="flex h-64 w-full items-center justify-center text-xs font-mono text-muted-foreground">
      Carregando módulo de engenharia...
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />

              <Route path="planos" element={<PlansListPage />} />
              <Route path="planos/novo" element={<PlanWorkspacePage />} />
              <Route path="planos/:id" element={<PlanWorkspacePage />} />

              <Route path="cadastros" element={<Navigate to="/cadastros/clientes" replace />} />
              <Route path="cadastros/clientes" element={<CatalogHubPage />} />
              <Route path="cadastros/guindastes" element={<CatalogHubPage />} />
              <Route path="cadastros/caminhoes" element={<CatalogHubPage />} />
              <Route path="cadastros/acessorios" element={<CatalogHubPage />} />
              <Route path="cadastros/dispositivos" element={<CatalogHubPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  )
}
