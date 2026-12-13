// SOLID: OCP — PROVEE EL REPOSITORIO DE SESIÓN CONFIGURABLE SEGÚN LA VARIABLE DE ENTORNO VITE_DATA_SOURCE.

import { SessionApiError, type AuthProvider, type SessionRepository } from './sessionRepository'
import { SessionMockRepository } from './sessionMock'
import type { SessionUser, Tenant } from '../types/session'

export * from './sessionRepository'
export * from './sessionMock'

class UnavailableSessionApiRepository implements SessionRepository {
  async getCurrentUser(): Promise<SessionUser | null> {
    return null
  }

  async getCurrentTenant(): Promise<Tenant | null> {
    return null
  }

  async signIn(): Promise<SessionUser> {
    throw new SessionApiError('Servicio de identidad en backend no disponible todavía.', 'service_unavailable')
  }

  async signInWithProvider(_provider: AuthProvider): Promise<SessionUser> {
    throw new SessionApiError('Servicio de identidad en backend no disponible todavía.', 'service_unavailable')
  }

  async signOut(): Promise<void> {
    // Sin sesión remota activa
  }
}

let sessionRepositoryInstance: SessionRepository | null = null

export function getSessionRepository(): SessionRepository {
  if (sessionRepositoryInstance) {
    return sessionRepositoryInstance
  }

  const dataSource = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim()
  sessionRepositoryInstance =
    dataSource === 'api' ? new UnavailableSessionApiRepository() : new SessionMockRepository()
  return sessionRepositoryInstance
}

export function setSessionRepository(repository: SessionRepository | null): void {
  sessionRepositoryInstance = repository
}
