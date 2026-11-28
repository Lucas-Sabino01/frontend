import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface FieldErrorProps {
  message?: string
  className?: string
}

export function FieldError({ message, className }: FieldErrorProps) {
  if (!message) return null
  return (
    <p
      role="alert"
      className={cn(
        "mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-red-600 dark:text-red-400 animate-in fade-in-50 duration-150",
        className
      )}
    >
      <AlertCircle className="size-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  )
}
