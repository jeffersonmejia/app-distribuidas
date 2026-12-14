// SOLID: OCP — FACTORY PARA OBTENER EL REPOSITORIO DE CONFIGURACIÓN SEGÚN VITE_DATA_SOURCE.

import { getAuthSession } from '../../../lib/sessionStore'
import type { OrganizationSettings, SettingsUserPage } from '../types'
import { SettingsApiError, type SettingsRepository } from './settingsRepository'
import { SettingsMockRepository } from './settingsMock'

export * from './settingsRepository'
export * from './settingsMock'

// SOLID: SRP — PROVEE UNA VISTA DE SOLO LECTURA EN MODO API PARA NO ROMPER LA NAVEGACIÓN DE CONFIGURACIÓN.
class ReadOnlySettingsApiRepository implements SettingsRepository {
  async getOrganizationSettings(): Promise<OrganizationSettings> {
    const session = getAuthSession()
    const tenantShort = session.tenantId ? session.tenantId.slice(0, 8) : 'sin-asignar'
    return {
      organizationCode: `TENANT-${tenantShort.toUpperCase()}`,
      legalName: `Organización ${tenantShort}`,
      ruc: '0000000000001',
      currency: 'USD',
      phone: '',
      fiscalAddress: 'Configuración administrada por provisión operativa',
      taxEmail: 'soporte@erp.local',
    }
  }

  async updateOrganizationSettings(): Promise<OrganizationSettings> {
    throw new SettingsApiError(
      'La edición de organización está en modo solo lectura para este cierre.',
      'service_unavailable',
    )
  }

  async listUsers(_filters?: unknown, page = 0): Promise<SettingsUserPage> {
    const session = getAuthSession()
    const items = session.actorId
      ? [
          {
            id: session.actorId,
            fullName: 'Usuario autenticado',
            email: `actor-${session.actorId.slice(0, 8)}@erp.local`,
            role: `${session.permissions.length} permisos activos`,
            status: 'ACTIVE' as const,
          },
        ]
      : []
    return {
      items,
      page,
      size: 5,
      hasNext: false,
      total: items.length,
    }
  }
}

let repositoryInstance: SettingsRepository | null = null

export function getSettingsRepository(): SettingsRepository {
  if (repositoryInstance) return repositoryInstance

  const dataSource = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim()
  repositoryInstance =
    dataSource === 'api' ? new ReadOnlySettingsApiRepository() : new SettingsMockRepository()
  return repositoryInstance
}

export function setSettingsRepositoryForTesting(repo: SettingsRepository | null): void {
  repositoryInstance = repo
}
