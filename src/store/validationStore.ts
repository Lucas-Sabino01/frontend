import { create } from "zustand"
import type { z } from "zod"
import { formatZodIssues } from "@/lib/validation"

export type ValidationScope =
  | "planStep1"
  | "planStep2"
  | "quickCustomer"
  | "quickCrane"
  | "quickTruck"
  | "catalog"

interface ValidationResult<T> {
  success: boolean
  data?: T
  errors: Record<string, string>
  firstError?: string
}

interface ValidationState {
  errors: Record<ValidationScope, Record<string, string>>
  validate: <T>(
    scope: ValidationScope,
    schema: z.ZodType<T>,
    values: unknown
  ) => ValidationResult<T>
  clearField: (scope: ValidationScope, field: string) => void
  clearScope: (scope: ValidationScope) => void
}

const initialErrors: Record<ValidationScope, Record<string, string>> = {
  planStep1: {},
  planStep2: {},
  quickCustomer: {},
  quickCrane: {},
  quickTruck: {},
  catalog: {},
}

export const useValidationStore = create<ValidationState>((set) => ({
  errors: { ...initialErrors },

  validate: (scope, schema, values) => {
    const parsed = schema.safeParse(values)
    if (parsed.success) {
      set((state) => ({
        errors: {
          ...state.errors,
          [scope]: {},
        },
      }))
      return { success: true, data: parsed.data, errors: {} }
    }

    const mapped = formatZodIssues(parsed.error.issues)
    const firstError = Object.values(mapped)[0]
    set((state) => ({
      errors: {
        ...state.errors,
        [scope]: mapped,
      },
    }))
    return {
      success: false,
      errors: mapped,
      firstError,
    }
  },

  clearField: (scope, field) =>
    set((state) => {
      const current = state.errors[scope]
      if (!current || !current[field]) return state
      const next = { ...current }
      delete next[field]
      return {
        errors: {
          ...state.errors,
          [scope]: next,
        },
      }
    }),

  clearScope: (scope) =>
    set((state) => ({
      errors: {
        ...state.errors,
        [scope]: {},
      },
    })),
}))

