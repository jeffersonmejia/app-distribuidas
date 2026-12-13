// SOLID: SRP — DEFINE LOS TIPOS Y CONTRATOS DE CONFIGURACIÓN DE LA ORGANIZACIÓN.

export interface OrganizationSettings {
  organizationCode: string
  legalName: string
  ruc: string
  currency: 'USD'
  phone: string
  fiscalAddress: string
  taxEmail: string
}

export interface OrganizationSettingsInput {
  legalName: string
  ruc: string
  phone: string
  fiscalAddress: string
  taxEmail: string
}

export type SettingsUserStatus = 'ACTIVE' | 'INACTIVE'

export interface SettingsUser {
  id: string
  fullName: string
  email: string
  role: string
  status: SettingsUserStatus
}

export interface SettingsUserFilters {
  search?: string
  status?: SettingsUserStatus | ''
}

export interface SettingsUserPage {
  items: SettingsUser[]
  page: number
  size: number
  hasNext: boolean
  total: number
}
