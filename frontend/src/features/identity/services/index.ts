// SOLID: OCP — PROVEE EL REPOSITORIO DE SESIÓN CONFIGURABLE SEGÚN LA VARIABLE DE ENTORNO VITE_DATA_SOURCE.

import type { SessionRepository } from './sessionRepository'
import { SessionMockRepository } from './sessionMock'
import { SessionApiRepository } from './sessionApi'

export * from './sessionRepository'
export * from './sessionMock'
export * from './sessionApi'
export * from './oidcClient'

let sessionRepositoryInstance: SessionRepository | null = null

export function getSessionRepository(): SessionRepository {
  if (sessionRepositoryInstance) {
    return sessionRepositoryInstance
  }

  const dataSource = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim()
  sessionRepositoryInstance =
    dataSource === 'api' ? new SessionApiRepository() : new SessionMockRepository()
  return sessionRepositoryInstance
}

export function setSessionRepository(repository: SessionRepository | null): void {
  sessionRepositoryInstance = repository
}
