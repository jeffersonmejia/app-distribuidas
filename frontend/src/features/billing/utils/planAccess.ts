// SOLID: SRP — DECIDE SI UN MÓDULO DE LA APP ESTÁ INCLUIDO EN EL PLAN, SEGÚN LOS PERMISOS DE LA MEMBRESÍA.

import type { PlanModule } from '../types/billing'

const MODULE_PERMISSION_PREFIX: Record<string, string> = {
  '/crm': 'crm:',
  '/inventory': 'inventory:',
  '/pos': 'pos:',
  '/accounting': 'accounting:',
  '/projects': 'projects:',
  '/marketing': 'marketing:',
}

export const MODULE_LABELS: Record<PlanModule, string> = {
  CRM: 'Clientes (CRM)',
  INVENTORY: 'Inventario',
  POS: 'Ventas / Punto de venta',
  ACCOUNTING: 'Contabilidad',
  PROJECTS: 'Proyectos y tareas',
  MARKETING: 'Marketing por correo',
  USERS: 'Gestión de usuarios',
}

/**
 * Sin permisos cargados (modo mock o sesión de desarrollo) no se restringe nada:
 * el backend sigue siendo quien autoriza cada petición.
 */
export function isPathIncludedInPlan(path: string, permissions: readonly string[]): boolean {
  if (permissions.length === 0) {
    return true
  }
  const base = Object.keys(MODULE_PERMISSION_PREFIX).find(
    (modulePath) => path === modulePath || path.startsWith(`${modulePath}/`),
  )
  if (!base) {
    return true
  }
  const prefix = MODULE_PERMISSION_PREFIX[base]
  return permissions.some((permission) => permission.startsWith(prefix))
}
