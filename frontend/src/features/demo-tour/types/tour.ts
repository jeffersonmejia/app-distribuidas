// SOLID: ISP — DEFINE CONTRATOS DE PASOS Y CONFIGURACIÓN DEL TOUR AUTOMÁTICO DE PRESENTACIÓN.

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

export interface TourStep {
  id: string
  route: string
  navSelector?: string
  clickSelector?: string
  targetSelector: string
  title: string
  icon: TourIconName
  summary: string
  weight: number
  action?: TourActionType
  demoEmail?: string
}

export type TourDurationMinutes = 3 | 5 | 10 | 15
