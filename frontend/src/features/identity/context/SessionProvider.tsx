// SOLID: SRP — PROVEE EL ESTADO GLOBAL DE SESIÓN Y TENANT DEL USUARIO A LA APLICACIÓN.

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { subscribeSessionChanged, subscribeUnauthorized } from '../../../lib/sessionStore'
import { SessionContext, type SessionContextValue } from './SessionContext'
import { getSessionRepository, SessionApiError, type AuthProvider, type SessionRepository } from '../services'
import { loadThemePreference } from '../services/themePreference'
import type { SessionUser, Tenant } from '../types/session'

export interface SessionProviderProps {
  children: ReactNode
  repository?: SessionRepository
}

export function SessionProvider({ children, repository }: SessionProviderProps) {
  const repo = repository ?? getSessionRepository()

  const [user, setUser] = useState<SessionUser | null>(null)
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadSession = useCallback(async () => {
    setIsLoading(true)
    try {
      const currentUser = await repo.getCurrentUser()
      const currentTenant = await repo.getCurrentTenant()

      setUser(currentUser)
      setTenant(currentTenant)
      if (currentUser) {
        void loadThemePreference()
      }
    } catch {
      setUser(null)
      setTenant(null)
    } finally {
      setIsLoading(false)
    }
  }, [repo])

  useEffect(() => {
    void loadSession()
  }, [loadSession])

  useEffect(() => {
    const unsubUnauthorized = subscribeUnauthorized(() => {
      setUser(null)
      setTenant(null)
    })
    const unsubChanged = subscribeSessionChanged(() => {
      void loadSession()
    })
    return () => {
      unsubUnauthorized()
      unsubChanged()
    }
  }, [loadSession])

  const handleSignIn = useCallback(
    async (email?: string, password?: string) => {
      let signedInUser: SessionUser | null = null
      if (repo.signIn) {
        signedInUser = await repo.signIn(email ?? '', password)
        setUser(signedInUser)
      } else {
        signedInUser = await repo.getCurrentUser()
        setUser(signedInUser)
      }
      const currentTenant = await repo.getCurrentTenant()
      setTenant(currentTenant)
    },
    [repo],
  )

  const handleSignInWithProvider = useCallback(
    async (provider: AuthProvider) => {
      if (repo.signInWithProvider) {
        const signedInUser = await repo.signInWithProvider(provider)
        setUser(signedInUser)
      } else if (repo.signIn) {
        const signedInUser = await repo.signIn()
        setUser(signedInUser)
      } else {
        const signedInUser = await repo.getCurrentUser()
        setUser(signedInUser)
      }
      const currentTenant = await repo.getCurrentTenant()
      setTenant(currentTenant)
    },
    [repo],
  )

  const handleCompleteOidcCallback = useCallback(
    async (search: string) => {
      if (!repo.completeOidcLogin) {
        throw new SessionApiError('El proveedor de sesión actual no utiliza callback OIDC.', 'service_unavailable')
      }
      const signedInUser = await repo.completeOidcLogin(search)
      setUser(signedInUser)
      const currentTenant = await repo.getCurrentTenant()
      setTenant(currentTenant)
    },
    [repo],
  )

  const handleSignOut = useCallback(async () => {
    await repo.signOut()
    setUser(null)
    setTenant(null)
  }, [repo])

  const handleRefreshSession = useCallback(async () => {
    repo.refresh?.()
    await loadSession()
  }, [repo, loadSession])

  const value: SessionContextValue = {
    user,
    tenant,
    isLoading,
    signIn: handleSignIn,
    signInWithProvider: handleSignInWithProvider,
    completeOidcCallback: handleCompleteOidcCallback,
    signOut: handleSignOut,
    refreshSession: handleRefreshSession,
  }

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
