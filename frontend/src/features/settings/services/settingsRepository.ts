// SOLID: ISP — DEFINE LA INTERFAZ DEL REPOSITORIO Y ERRORES TIPADOS DE CONFIGURACIÓN.

import type {
  OrganizationSettings,
  OrganizationSettingsInput,
  SettingsUserFilters,
  SettingsUserPage,
} from '../types'

export type SettingsErrorKind =
  | 'validation'
  | 'not_found'
  | 'conflict'
  | 'service_unavailable'
  | 'unknown'

export class SettingsApiError extends Error {
  readonly kind: SettingsErrorKind
  readonly code?: string

  constructor(message: string, kind: SettingsErrorKind, code?: string) {
    super(message)
    this.name = 'SettingsApiError'
    this.kind = kind
    this.code = code
  }
}

export interface SettingsRepository {
  getOrganizationSettings(): Promise<OrganizationSettings>
  updateOrganizationSettings(input: OrganizationSettingsInput): Promise<OrganizationSettings>
  listUsers(filters?: SettingsUserFilters, page?: number): Promise<SettingsUserPage>
}
