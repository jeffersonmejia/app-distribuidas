// SOLID: ISP — CONTRATOS DE PASOS, ENFOQUES EJECUTIVO Y TÉCNICO, Y FOCO INTERNO DEL TOUR.

export type TourIconName =
  | 'sparkles'
  | 'key'
  | 'sidebar'
  | 'dashboard'
  | 'shield'
  | 'users'
  | 'inventory'
  | 'pos'
  | 'accounting'
  | 'projects'
  | 'marketing'
  | 'settings'
  | 'role'
  | 'check'

export type TourActionType =
  | 'none'
  | 'login-admin'
  | 'login-vendedor'
  | 'login-contador'
  | 'crud-crm'
  | 'crud-inventory'
  | 'crud-pos'
  | 'crud-accounting'
  | 'crud-projects'
  | 'crud-marketing'
  | 'crud-settings'

export interface TechBadge {
  name: string
  version: string
  icon: 'java' | 'spring' | 'postgres' | 'react' | 'ts' | 'vite' | 'keycloak' | 'azure' | 'paypal' | 'docker' | 'shield' | 'chart'
}

export interface TourStep {
  id: string
  route: string
  navSelector?: string
  clickSelector?: string
  targetSelector: string
  innerSelector?: string
  innerLabel?: string
  title: string
  icon: TourIconName
  summary: string
  techStack: TechBadge[]
  techJustification: string
  weight: number
  action?: TourActionType
  demoEmail?: string
}

export type TourDurationMinutes = 3 | 5 | 10 | 15

export type TourRoleFilter =
  | 'todos'
  | 'admin'
  | 'gerente'
  | 'ventas'
  | 'contabilidad'
  | 'inventario'
  | 'operaciones'

export interface TourRoleOption {
  value: TourRoleFilter
  label: string
}
