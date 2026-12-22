// SOLID: SRP — IMPLEMENTA EL REPOSITORIO DE SESIÓN REAL CONTRA OIDC PKCE Y /api/v1/identity/me.

import { clearAuthSession, getAuthSession } from '../../../lib/sessionStore'
import type { SessionUser, Tenant } from '../types/session'
import {
  completeOidcCallback,
  fetchIdentityProfile,
  isOidcConfigured,
  signInWithOidcCredentials,
  startOidcLogin,
  startOidcLogout,
} from './oidcClient'
import { SessionApiError, type AuthProvider, type SessionRepository } from './sessionRepository'

export class SessionApiRepository implements SessionRepository {
  private currentUser: SessionUser | null = null
  private currentTenant: Tenant | null = null

  async getCurrentUser(): Promise<SessionUser | null> {
    const session = getAuthSession()
    if (!session.accessToken) {
      this.currentUser = null
      this.currentTenant = null
      return null
    }
    if (this.currentUser && this.currentUser.id === session.actorId) {
      return this.currentUser
    }
    try {
      const profile = await fetchIdentityProfile(session.accessToken)
      this.currentUser = profile.user
      this.currentTenant = profile.tenant
      return this.currentUser
    } catch {
      clearAuthSession()
      this.currentUser = null
      this.currentTenant = null
      return null
    }
  }

  async getCurrentTenant(): Promise<Tenant | null> {
    if (!this.currentTenant && !this.currentUser) {
      await this.getCurrentUser()
    }
    return this.currentTenant
  }

  async signIn(email?: string, password?: string): Promise<SessionUser> {
    const existing = await this.getCurrentUser()
    if (existing) {
      return existing
    }
    if (!isOidcConfigured()) {
      throw new SessionApiError(
        'Configura VITE_OIDC_ISSUER para iniciar sesión con Keycloak.',
        'service_unavailable',
      )
    }
    const { user, tenant } = await signInWithOidcCredentials(email ?? '', password ?? '')
    this.currentUser = user
    this.currentTenant = tenant
    return user
  }

  async signInWithProvider(provider: AuthProvider): Promise<SessionUser> {
    const existing = await this.getCurrentUser()
    if (existing) {
      return existing
    }
    if (!isOidcConfigured()) {
      throw new SessionApiError(
        'Configura VITE_OIDC_ISSUER para iniciar sesión federada con Keycloak.',
        'service_unavailable',
      )
    }
    await startOidcLogin(provider)
    return new Promise<SessionUser>(() => { /* redirect */ })
  }

  async completeOidcLogin(search: string): Promise<SessionUser> {
    const { user, tenant } = await completeOidcCallback(search)
    this.currentUser = user
    this.currentTenant = tenant
    return user
  }

  refresh(): void {
    this.currentUser = null
    this.currentTenant = null
  }

  async signOut(): Promise<void> {
    const idToken = getAuthSession().idToken ?? null
    clearAuthSession()
    this.currentUser = null
    this.currentTenant = null
    await startOidcLogout(idToken)
  }
}
