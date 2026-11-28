import { api } from "./api"
import type {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MfaVerifyRequest,
  ResetPasswordRequest,
  UserPrincipal,
} from "@/types/liftcore"

export const authService = {
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/login", credentials, {
      skipAuthRefresh: true,
    })
    return data
  },

  async verifyMfa(payload: MfaVerifyRequest): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/mfa/verify", payload, {
      skipAuthRefresh: true,
    })
    return data
  },

  async refresh(): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/refresh", {}, {
      skipAuthRefresh: true,
    })
    return data
  },

  async logout(): Promise<void> {
    try {
      await api.post("/auth/logout", {}, { skipAuthRefresh: true })
    } finally {
    }
  },

  async getMe(): Promise<UserPrincipal> {
    const { data } = await api.get<UserPrincipal>("/auth/me")
    return data
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<void> {
    await api.post("/auth/forgot-password", payload, { skipAuthRefresh: true })
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<void> {
    await api.post("/auth/reset-password", payload, { skipAuthRefresh: true })
  },
}
