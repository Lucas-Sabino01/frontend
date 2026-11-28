import type { Role } from "@/types/liftcore"

export const PERMISSIONS = {
  "catalog:write": ["ENGINEER", "ADMIN"],
  "plan:create": ["RIGGER", "ENGINEER", "ADMIN"],
  "plan:update": ["RIGGER", "ENGINEER", "ADMIN"],
  "plan:delete": ["ENGINEER", "ADMIN"],
  "attachment:write": ["RIGGER", "ENGINEER", "ADMIN"],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof PERMISSIONS

export function hasPermission(roles: readonly Role[] | undefined, permission: Permission): boolean {
  if (!roles?.length) return false
  const allowed: readonly Role[] = PERMISSIONS[permission]
  return roles.some((r) => allowed.includes(r))
}

export function primaryRole(roles: readonly Role[] | undefined): Role | null {
  const order: Role[] = ["ADMIN", "ENGINEER", "RIGGER", "VIEWER"]
  return order.find((r) => roles?.includes(r)) ?? null
}
