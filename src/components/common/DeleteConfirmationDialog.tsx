import * as React from "react"
import { AlertTriangle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

interface DeleteConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  itemName?: string
  onConfirm: () => Promise<void>
  conflictMessage?: string | null
}

export function DeleteConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  itemName,
  onConfirm,
  conflictMessage,
}: DeleteConfirmationDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false)

  const handleConfirm = async () => {
    try {
      setIsDeleting(true)
      await onConfirm()
      onOpenChange(false)
    } catch {
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md bg-card border-border text-foreground shadow-2xl">
        <SheetHeader className="text-left space-y-2">
          <div className="flex items-center gap-2 text-destructive">
            <Trash2 className="size-5" />
            <SheetTitle className="text-lg font-heading text-foreground">{title}</SheetTitle>
          </div>
          <SheetDescription className="text-sm text-muted-foreground">
            {description}
          </SheetDescription>
        </SheetHeader>

        {itemName && (
          <div className="my-4 rounded-xl bg-muted/40 p-3.5 border border-border text-sm font-medium text-foreground">
            {itemName}
          </div>
        )}

        {conflictMessage && (
          <div className="my-4 rounded-xl border border-amber-300 dark:border-amber-600/40 bg-amber-50 dark:bg-amber-950/20 p-3 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <strong className="block text-amber-950 dark:text-amber-100 font-semibold mb-1">
                Ação Bloqueada por Integridade (409 Conflict)
              </strong>
              {conflictMessage}
            </div>
          </div>
        )}

        <SheetFooter className="mt-6 flex flex-row justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            className="border-border bg-card hover:bg-muted text-foreground rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isDeleting || !!conflictMessage}
            className="gap-1.5 rounded-xl font-bold"
          >
            {isDeleting ? "Excluindo..." : "Confirmar Exclusão"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
