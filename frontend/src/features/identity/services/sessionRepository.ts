// SOLID: ISP - DEFINE LA INTERFAZ PARA EL MANEJO DE SESIÓN Y OBTENCIÓN DEL TENANT ASOCIADO AL USUARIO.

import type { SessionUser, Tenant } from '../types/session'

export type AuthProvider = 'google' | 'microsoft'

export type SessionErrorKind = 'service_unavailable' | 'unauthorized' | 'unknown'

export class SessionApiError extends Error {
  readonly kind: SessionErrorKind

  constructor(message: string, kind: SessionErrorKind) {
    super(message)
    this.name = 'SessionApiError'
    this.kind = kind
  }
}

export interface SessionRepository {
  getCurrentUser(): Promise<SessionUser | null>
  getCurrentTenant(): Promise<Tenant | null>
  signIn?(email?: string, password?: string): Promise<SessionUser>
  signInWithProvider?(provider: AuthProvider): Promise<SessionUser>
  completeOidcLogin?(search: string): Promise<SessionUser>
  /** Descarta la sesión cacheada para volver a leer el perfil (p. ej. tras crear la empresa). */
  refresh?(): void
  signOut(): Promise<void>
}
