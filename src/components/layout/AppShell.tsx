import { useEffect } from "react"
import { Outlet } from "react-router"
import { Sidebar } from "./Sidebar"
import { Header } from "./Header"
import { Toaster } from "@/components/ui/sonner"
import { useSidebarStore } from "@/store/sidebarStore"
import { cn } from "@/lib/utils"

export function AppShell() {
  const { isOpen, toggleSidebar } = useSidebarStore()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar])

  return (
    <div className="flex min-h-screen bg-background text-foreground transition-colors duration-150">
      <aside
        className={cn(
          "hidden md:block sticky top-0 h-screen z-30 transition-[width] duration-200 ease-in-out shrink-0 overflow-hidden select-none",
          isOpen ? "w-64" : "w-0"
        )}
      >
        <div className="w-64 h-full">
          <Sidebar className="h-full w-64" />
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <Toaster position="top-right" richColors closeButton />
    </div>
  )
}

