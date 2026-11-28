import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react"
import { SAFETY_META } from "@/lib/domain"
import type { SafetyStatus } from "@/types/liftcore"
import { cn } from "@/lib/utils"

interface SafetyBadgeProps {
  status: SafetyStatus
  utilizationRate?: number
  className?: string
  showIcon?: boolean
}

export function SafetyBadge({ status, utilizationRate, className, showIcon = true }: SafetyBadgeProps) {
  const meta = SAFETY_META[status] || SAFETY_META.OK

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border font-data transition-all",
        meta.className,
        className
      )}
      title={meta.description}
    >
      {showIcon && (
        <>
          {status === "OK" && <CheckCircle2 className="size-3.5 text-safety-ok" />}
          {status === "ATTENTION" && <AlertTriangle className="size-3.5 text-safety-attention" />}
          {status === "CRITICAL" && <ShieldAlert className="size-3.5 text-safety-critical animate-pulse" />}
        </>
      )}
      <span>{meta.label}</span>
      {utilizationRate != null && (
        <span className="opacity-90 pl-1 border-l border-current/30">
          {utilizationRate.toFixed(2)}%
        </span>
      )}
    </span>
  )
}
