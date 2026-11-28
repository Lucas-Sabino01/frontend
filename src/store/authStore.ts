import { create } from "zustand"

import { hasPermission, type Permission } from "@/lib/rbac"
import type { AuthResponse, UserPrincipal } from "@/types/liftcore"

export type AuthStatus = "bootstrapping" | "authenticated" | "unauthenticated"

interface AuthState {
  status: AuthStatus
  accessToken: string | null
  user: UserPrincipal | null

  setSession: (session: AuthResponse) => void
  setAccessToken: (token: string) => void
  setUser: (user: UserPrincipal) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: "bootstrapping",
  accessToken: null,
  user: null,

  setSession: ({ accessToken, user }) => set({ status: "authenticated", accessToken, user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setUser: (user) => set({ user }),
  clearSession: () => set({ status: "unauthenticated", accessToken: null, user: null }),
}))

export const useCurrentUser = () => useAuthStore((s) => s.user)

export const usePermission = (permission: Permission) =>
  useAuthStore((s) => hasPermission(s.user?.roles, permission))
