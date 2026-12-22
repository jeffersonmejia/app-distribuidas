// SOLID: SRP — AUTENTICACIÓN LOCAL SEGURA PARA EL TOUR AUTOMÁTICO SIN CREDENCIALES HARDCODEADAS.

import { fetchIdentityProfile } from '../../identity/services/oidcClient'
import { clearAuthSession, notifySessionChanged } from '../../../lib/sessionStore'

const TOUR_STORAGE_KEY = 'erp.demo_tour.enabled'

export function isLocalDemoEnvironment(): boolean {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === '127.0.0.1' || host === 'localhost'
}

export function isTourFeatureAvailable(): boolean {
  if (!isLocalDemoEnvironment()) return false
  const flag = import.meta.env['VITE_DEMO_TOUR']
  return flag !== 'false'
}

export function readTourTogglePreference(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    const stored = window.localStorage.getItem(TOUR_STORAGE_KEY)
    if (stored === 'true') return true
    if (stored === 'false') return false
  } catch {
    // Ignore storage access errors
  }
  return import.meta.env['VITE_DEMO_TOUR'] === 'true'
}

export function saveTourTogglePreference(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TOUR_STORAGE_KEY, enabled ? 'true' : 'false')
    }
  } catch {
    // Ignore storage access errors
  }
}

function resolveTourCredential(kind: 'admin' | 'role'): string {
  const key = kind === 'admin' ? 'VITE_DEMO_TOUR_ADMIN_CRED' : 'VITE_DEMO_TOUR_ROLE_CRED'
  const raw = import.meta.env[key]
  return typeof raw === 'string' ? raw.trim() : ''
}

export async function performLocalTourLogin(email: string, kind: 'admin' | 'role'): Promise<boolean> {
  if (!isLocalDemoEnvironment()) {
    return false
  }
  const issuer = String(import.meta.env['VITE_OIDC_ISSUER'] ?? '').replace(/\/+$/, '')
  const clientId = String(import.meta.env['VITE_OIDC_CLIENT_ID'] ?? 'erp-frontend').trim()
  const credential = resolveTourCredential(kind)
  if (!issuer || !credential) {
    return false
  }
  // Seguridad: solo permite direct-grant contra Keycloak local.
  if (!issuer.startsWith('http://127.0.0.1:') && !issuer.startsWith('http://localhost:')) {
    return false
  }

  clearAuthSession()
  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'password',
    username: email,
    password: credential,
    scope: 'openid profile email',
  })

  try {
    const response = await fetch(`${issuer}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })
    if (!response.ok) {
      return false
    }
    const tokens = (await response.json()) as { access_token?: string; id_token?: string }
    if (!tokens.access_token) {
      return false
    }
    await fetchIdentityProfile(tokens.access_token, tokens.id_token)
    notifySessionChanged()
    return true
  } catch {
    return false
  }
}
