import * as React from "react"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DatePickerProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
]

const WEEKDAY_NAMES = ["D", "S", "T", "Q", "Q", "S", "S"]

export function DatePicker({
  value,
  onChange,
  placeholder = "DD/MM/AAAA",
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const selectedDate = React.useMemo(() => {
    if (!value) return null
    const [y, m, d] = value.split("-").map(Number)
    if (!y || !m || !d) return null
    return new Date(y, m - 1, d)
  }, [value])

  const [viewDate, setViewDate] = React.useState<Date>(() => {
    if (selectedDate) return new Date(selectedDate)
    return new Date()
  })

  React.useEffect(() => {
    if (selectedDate) {
      setViewDate(new Date(selectedDate))
    }
  }, [selectedDate])

  const currentYear = viewDate.getFullYear()
  const currentMonth = viewDate.getMonth()

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation()
    setViewDate(new Date(currentYear, currentMonth - 1, 1))
  }

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation()
    setViewDate(new Date(currentYear, currentMonth + 1, 1))
  }

  const handleSelectDay = (day: number) => {
    const yyyy = currentYear
    const mm = String(currentMonth + 1).padStart(2, "0")
    const dd = String(day).padStart(2, "0")
    onChange(`${yyyy}-${mm}-${dd}`)
    setOpen(false)
  }

  const handleSelectToday = (e: React.MouseEvent) => {
    e.stopPropagation()
    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, "0")
    const dd = String(now.getDate()).padStart(2, "0")
    onChange(`${yyyy}-${mm}-${dd}`)
    setViewDate(now)
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange("")
    setOpen(false)
  }

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
  const firstDayWeekday = new Date(currentYear, currentMonth, 1).getDay()
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate()

  const leadingDays = Array.from({ length: firstDayWeekday }, (_, i) => {
    return prevMonthDays - firstDayWeekday + i + 1
  })

  const currentDays = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  const totalCells = Math.ceil((firstDayWeekday + daysInMonth) / 7) * 7
  const trailingCount = totalCells - (leadingDays.length + currentDays.length)
  const trailingDays = Array.from({ length: trailingCount }, (_, i) => i + 1)

  const today = new Date()
  const isToday = (day: number) =>
    today.getFullYear() === currentYear &&
    today.getMonth() === currentMonth &&
    today.getDate() === day

  const isSelected = (day: number) =>
    selectedDate?.getFullYear() === currentYear &&
    selectedDate?.getMonth() === currentMonth &&
    selectedDate?.getDate() === day

  const formattedDisplay = React.useMemo(() => {
    if (!selectedDate) return ""
    const dd = String(selectedDate.getDate()).padStart(2, "0")
    const mm = String(selectedDate.getMonth() + 1).padStart(2, "0")
    const yyyy = selectedDate.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }, [selectedDate])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 py-1.5 text-xs font-mono text-foreground transition-colors hover:border-primary/50 hover:bg-muted/30 focus:border-primary focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 shadow-xs",
          className
        )}
      >
        <span className={cn("truncate", !formattedDisplay && "text-muted-foreground")}>
          {formattedDisplay || placeholder}
        </span>
        <CalendarIcon className="size-3.5 shrink-0 text-primary" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[270px] border border-border bg-popover text-popover-foreground p-3 font-mono shadow-xl rounded-2xl"
      >
        <div className="flex items-center justify-between pb-2 border-b border-border mb-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Mês anterior"
          >
            <ChevronLeft className="size-4" />
          </button>

          <span className="text-xs font-bold text-foreground uppercase tracking-wider">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </span>

          <button
            type="button"
            onClick={handleNextMonth}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Próximo mês"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground font-semibold mb-1">
          {WEEKDAY_NAMES.map((w, idx) => (
            <div key={idx} className="h-5 flex items-center justify-center">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {leadingDays.map((d, idx) => (
            <div
              key={`lead-${idx}`}
              className="flex h-7 items-center justify-center text-[11px] text-muted-foreground/40 select-none"
            >
              {d}
            </div>
          ))}

          {currentDays.map((day) => {
            const active = isSelected(day)
            const current = isToday(day)
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleSelectDay(day)}
                className={cn(
                  "flex h-7 items-center justify-center rounded-lg text-xs transition-colors",
                  active
                    ? "bg-primary text-primary-foreground font-bold shadow-xs"
                    : current
                    ? "border border-primary/50 text-primary font-semibold hover:bg-primary/10"
                    : "text-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {day}
              </button>
            )
          })}

          {trailingDays.map((d, idx) => (
            <div
              key={`trail-${idx}`}
              className="flex h-7 items-center justify-center text-[11px] text-muted-foreground/40 select-none"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border mt-2 text-[10px]">
          <button
            type="button"
            onClick={handleClear}
            className="text-muted-foreground hover:text-foreground transition-colors font-medium px-2 py-1 rounded-md hover:bg-muted"
          >
            Limpar
          </button>

          <button
            type="button"
            onClick={handleSelectToday}
            className="font-bold text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded-md hover:bg-primary/10"
          >
            Hoje
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
