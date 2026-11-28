import { create } from "zustand"

interface WorkspaceHeaderState {
  planTitle: string
  setPlanTitle: (title: string) => void
  requestFocusTitle: () => void
  focusTrigger: number
}

export const useWorkspaceHeaderStore = create<WorkspaceHeaderState>((set) => ({
  planTitle: "",
  setPlanTitle: (planTitle) => set({ planTitle }),
  focusTrigger: 0,
  requestFocusTitle: () => set((s) => ({ focusTrigger: s.focusTrigger + 1 })),
}))

