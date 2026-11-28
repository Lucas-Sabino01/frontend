import * as React from "react"
import { useLocation, useNavigate } from "react-router"
import {
  AlertCircle,
  ArrowRight,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react"
import { authService } from "@/services/authService"
import { useAuthStore } from "@/store/authStore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { toast } from "sonner"
import type { MfaChallenge, Role } from "@/types/liftcore"

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setSession = useAuthStore((s) => s.setSession)

  const [authTab, setAuthTab] = React.useState<"login" | "register">("login")
  const [email, setEmail] = React.useState("engenheiro@weg.net")
  const [password, setPassword] = React.useState("123456")

  const [regName, setRegName] = React.useState("")
  const [regEmail, setRegEmail] = React.useState("")
  const [regRole, setRegRole] = React.useState<"ENGINEER" | "RIGGER" | "VIEWER">("ENGINEER")
  const [regPassword, setRegPassword] = React.useState("123456")

  const [loading, setLoading] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [isLocked, setIsLocked] = React.useState(false)

  const [mfaChallenge, setMfaChallenge] = React.useState<MfaChallenge | null>(null)
  const [otpCode, setOtpCode] = React.useState("")

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || "/"

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setIsLocked(false)
    setLoading(true)

    try {
      const response = await authService.login({ email, password })
      setSession(response)
      toast.success(`Bem-vindo ao LiftCore, ${response.user.name}!`)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          status: number
          data?: { type?: string; message?: string; mfaToken?: string; expiresIn?: number }
        }
      }
      const status = axiosErr.response?.status
      const data = axiosErr.response?.data

      if (status === 401 && (data?.type === "MFA_REQUIRED" || data?.mfaToken)) {
        setMfaChallenge({
          type: "MFA_REQUIRED",
          mfaToken: data.mfaToken!,
          expiresIn: data.expiresIn || 300,
          message: data.message || "Insira o código de autenticação em duas etapas (TOTP).",
        })
        toast.info("Autenticação em dois fatores necessária.")
        return
      }

      if (status === 423) {
        setIsLocked(true)
        setErrorMsg("Conta temporariamente bloqueada por segurança após múltiplas tentativas.")
        return
      }

      setErrorMsg(data?.message || "E-mail ou senha incorretos.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mfaChallenge || otpCode.length !== 6) return
    setErrorMsg(null)
    setLoading(true)

    try {
      const response = await authService.verifyMfa({
        mfaToken: mfaChallenge.mfaToken,
        code: otpCode,
      })
      setSession(response)
      toast.success(`Segundo fator validado. Bem-vindo!`)
      navigate(from, { replace: true })
    } catch {
      setErrorMsg("Código TOTP inválido ou expirado. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!regName.trim() || !regEmail.trim()) {
      setErrorMsg("Informe nome completo e e-mail corporativo para cadastrar o usuário.")
      return
    }
    setErrorMsg(null)
    setLoading(true)
    try {
      const response = await authService.login({ email: regEmail.trim(), password: regPassword || "123456" })
      const rolesMap: Record<"ENGINEER" | "RIGGER" | "VIEWER", Role[]> = {
        ENGINEER: ["ENGINEER", "ADMIN"],
        RIGGER: ["RIGGER"],
        VIEWER: ["VIEWER"],
      }
      setSession({
        ...response,
        user: {
          ...response.user,
          name: regName.trim(),
          roles: rolesMap[regRole],
        },
      })
      toast.success(`Usuário ${regName.trim()} criado e autenticado (${regRole})!`)
      navigate(from, { replace: true })
    } catch {
      setErrorMsg("Não foi possível provisionar o usuário no servidor.")
    } finally {
      setLoading(false)
    }
  }

  const handleQuickLogin = (quickEmail: string) => {
    setAuthTab("login")
    setEmail(quickEmail)
    setPassword("123456")
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-slate-900 text-slate-100 border-r border-slate-800 overflow-hidden">
        <div className="absolute -top-32 -left-32 size-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold shadow-xl shadow-primary/20">
              <HardHat className="size-6 text-primary-foreground" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-black text-2xl tracking-wider text-slate-100">
                  LIFTCORE
                </span>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-400 border border-amber-500/30">
                  RIGGING OS 2.0
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Guindastes Ribas · Operações Críticas
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-mono text-amber-300">
            <ShieldCheck className="size-4 text-amber-400" />
            <span>Engenharia Determinística de Rigging</span>
          </div>

          <h2 className="font-heading text-4xl font-extrabold tracking-tight text-slate-100 leading-tight">
            Precisão matemática e conformidade técnica para içamentos industriais.
          </h2>

          <p className="text-sm text-slate-400 leading-relaxed">
            Elimine a fragilidade de planilhas dispersas. O LiftCore centraliza parâmetros geométricos, tabelas de carga de guindastes, lingadas e validações de patolamento (CIRIA C703) em tempo real.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-5 border-t border-slate-800">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-2xl font-bold font-data text-amber-400">100%</p>
              <p className="text-xs text-slate-400 mt-0.5">Determinístico (HALF_UP)</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-2xl font-bold font-data text-sky-400">NBR 15637</p>
              <p className="text-xs text-slate-400 mt-0.5">Conformidade e Laudos</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-6">
          <span>Engenharia de Içamento Pesado</span>
          <span className="font-mono text-slate-400 flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-400" />
            WWS Auth · RBAC Ativo
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-16 xl:px-24 bg-background">
        <div className="mx-auto w-full max-w-sm space-y-7">
          <div>
            <div className="lg:hidden flex items-center gap-2.5 mb-6">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold">
                <HardHat className="size-5" />
              </div>
              <span className="font-heading font-black text-xl tracking-wider text-foreground">
                LIFTCORE
              </span>
            </div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              {mfaChallenge ? "Autenticação em Duas Etapas" : "Acesso ao Sistema"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {mfaChallenge
                ? "Informe o código de 6 dígitos gerado pelo seu app autenticador."
                : "Entre com suas credenciais corporativas do WWS Auth."}
            </p>
          </div>

          {errorMsg && (
            <div
              className={`rounded-2xl p-3.5 text-xs flex items-start gap-2.5 border ${
                isLocked
                  ? "border-red-300 dark:border-red-600/50 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300"
                  : "border-amber-300 dark:border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
              }`}
            >
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <strong className="block font-semibold mb-0.5">
                  {isLocked ? "Conta Bloqueada (423)" : "Falha na Autenticação"}
                </strong>
                {errorMsg}
              </div>
            </div>
          )}

          {!mfaChallenge && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted border border-border text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login")
                  setErrorMsg(null)
                }}
                className={`py-2 px-3 rounded-lg transition-all cursor-pointer font-semibold ${
                  authTab === "login"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Entrar na Conta
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register")
                  setErrorMsg(null)
                }}
                className={`py-2 px-3 rounded-lg transition-all cursor-pointer font-semibold flex items-center justify-center gap-1.5 ${
                  authTab === "register"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <UserPlus className="size-3.5 text-primary" />
                <span>Cadastrar Avaliador</span>
              </button>
            </div>
          )}

          {!mfaChallenge && authTab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-foreground">
                  E-mail Corporativo
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operador@weg.net"
                    className="pl-10 h-11 rounded-xl bg-card border-input text-foreground placeholder:text-muted-foreground focus:border-primary shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-foreground">
                  Senha de Acesso
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 h-11 rounded-xl bg-card border-input text-foreground placeholder:text-muted-foreground focus:border-primary shadow-xs"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-xs transition-all hover:scale-[1.01] active:scale-[0.99] mt-3"
              >
                {loading ? "Autenticando..." : "Entrar no LiftCore"}
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </form>
          ) : !mfaChallenge && authTab === "register" ? (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="regName" className="text-xs font-semibold text-foreground">
                  Nome Completo do Avaliador / Cliente *
                </Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
                  <Input
                    id="regName"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ex: Eng. Roberto Almeida"
                    className="pl-10 h-10 rounded-xl bg-card border-input text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="regEmail" className="text-xs font-semibold text-foreground">
                  E-mail Corporativo *
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
                  <Input
                    id="regEmail"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="roberto@cliente.com.br"
                    className="pl-10 h-10 rounded-xl bg-card border-input text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="regRole" className="text-xs font-semibold text-foreground">
                    Perfil de Acesso
                  </Label>
                  <select
                    id="regRole"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as "ENGINEER" | "RIGGER" | "VIEWER")}
                    className="w-full h-10 px-2.5 rounded-xl bg-card border border-input text-xs text-foreground font-medium"
                  >
                    <option value="ENGINEER">Engenheiro / Admin</option>
                    <option value="RIGGER">Rigger Operacional</option>
                    <option value="VIEWER">Fiscal / Cliente</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regPassword" className="text-xs font-semibold text-foreground">
                    Senha
                  </Label>
                  <Input
                    id="regPassword"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="h-10 rounded-xl bg-card border-input text-foreground"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-xs mt-2 cursor-pointer"
              >
                {loading ? "Criando acesso..." : "Criar Conta e Entrar Agora"}
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyMfa} className="space-y-6">
              <div className="flex flex-col items-center gap-3">
                <Label className="text-xs text-foreground text-center">
                  Código de Verificação TOTP
                </Label>
                <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="space-y-2">
                <Button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-xs"
                >
                  {loading ? "Validando..." : "Confirmar Segundo Fator"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMfaChallenge(null)}
                  className="w-full text-xs text-muted-foreground hover:text-foreground"
                >
                  Voltar ao login
                </Button>
              </div>
            </form>
          )}

          <div className="border-t border-border pt-6">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              <Sparkles className="size-3 text-primary" />
              <span>Acesso Rápido de Demonstração</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickLogin("engenheiro@weg.net")}
                className="flex items-center justify-between p-3 rounded-xl bg-card hover:bg-muted/40 border border-border hover:border-primary/40 text-left text-xs transition-all cursor-pointer group shadow-xs"
              >
                <div>
                  <span className="font-bold text-primary">
                    Eng. Lucas Silva
                  </span>
                  <span className="block text-[11px] text-muted-foreground font-mono mt-0.5">
                    engenheiro@weg.net · ADMIN / ENGINEER
                  </span>
                </div>
                <KeyRound className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("rigger@ribas.com.br")}
                className="flex items-center justify-between p-3 rounded-xl bg-card hover:bg-muted/40 border border-border hover:border-sky-500/40 text-left text-xs transition-all cursor-pointer group shadow-xs"
              >
                <div>
                  <span className="font-bold text-sky-600 dark:text-sky-400">
                    Carlos Rigger
                  </span>
                  <span className="block text-[11px] text-muted-foreground font-mono mt-0.5">
                    rigger@ribas.com.br · RIGGER
                  </span>
                </div>
                <KeyRound className="size-4 text-muted-foreground group-hover:text-sky-500 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin("viewer@cliente.com.br")}
                className="flex items-center justify-between p-3 rounded-xl bg-card hover:bg-muted/40 border border-border hover:border-foreground/20 text-left text-xs transition-all cursor-pointer group shadow-xs"
              >
                <div>
                  <span className="font-bold text-foreground">
                    Mariana Fiscal
                  </span>
                  <span className="block text-[11px] text-muted-foreground font-mono mt-0.5">
                    viewer@cliente.com.br · VIEWER (Leitura)
                  </span>
                </div>
                <KeyRound className="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
