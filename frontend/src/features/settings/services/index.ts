// SOLID: OCP — FACTORY PARA OBTENER EL REPOSITORIO DE CONFIGURACIÓN SEGÚN VITE_DATA_SOURCE.

import type { OrganizationSettings, SettingsUserPage } from '../types'
import { SettingsApiError, type SettingsRepository } from './settingsRepository'
import { SettingsMockRepository } from './settingsMock'

export * from './settingsRepository'
export * from './settingsMock'

class UnavailableSettingsApiRepository implements SettingsRepository {
  async getOrganizationSettings(): Promise<OrganizationSettings> {
    throw new SettingsApiError('Servicio de configuración en backend no disponible todavía.', 'service_unavailable')
  }

  async updateOrganizationSettings(): Promise<OrganizationSettings> {
    throw new SettingsApiError('Servicio de configuración en backend no disponible todavía.', 'service_unavailable')
  }

  async listUsers(): Promise<SettingsUserPage> {
    throw new SettingsApiError('Servicio de configuración en backend no disponible todavía.', 'service_unavailable')
  }
}

let repositoryInstance: SettingsRepository | null = null

export function getSettingsRepository(): SettingsRepository {
  if (repositoryInstance) return repositoryInstance

  const dataSource = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim()
  repositoryInstance =
    dataSource === 'api' ? new UnavailableSettingsApiRepository() : new SettingsMockRepository()
  return repositoryInstance
}

export function setSettingsRepositoryForTesting(repo: SettingsRepository | null): void {
  repositoryInstance = repo
}
