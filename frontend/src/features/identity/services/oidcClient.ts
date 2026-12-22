// SOLID: SRP — IMPLEMENTA EL FLUJO OIDC AUTHORIZATION CODE + PKCE SIN PERSISTIR TOKENS EN STORAGE.

import { getApiBaseUrl } from '../../../lib/http'
import { setAuthSession } from '../../../lib/sessionStore'
import type { SessionUser, Tenant } from '../types/session'
import { resolveRoleLabel } from '../utils/roleLabel'
import { SessionApiError } from './sessionRepository'

const PKCE_STORAGE_KEY = 'erp_oidc_pkce_pending'

interface OidcDiscoveryDocument {
  authorization_endpoint: string
  token_endpoint: string
  end_session_endpoint?: string
}

interface PendingPkceState {
  state: string
  codeVerifier: string
  redirectUri: string
  tokenEndpoint: string
}

interface TokenResponse {
  access_token: string
  id_token?: string
  token_type?: string
}

export interface IdentityMeResponse {
  actorId: string
  tenants: Array<{
    id: string
    status: string
    permissions: string[]
    name?: string | null
  }>
}

export function getOidcConfig(): { issuer: string; clientId: string } {
  const issuer = String(import.meta.env['VITE_OIDC_ISSUER'] ?? '').trim().replace(/\/+$/, '')
  const clientId = String(import.meta.env['VITE_OIDC_CLIENT_ID'] ?? 'erp-frontend').trim()
  return { issuer, clientId }
}

export function isOidcConfigured(): boolean {
  const { issuer, clientId } = getOidcConfig()
  return issuer.length > 0 && clientId.length > 0
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function generateRandomUrlSafe(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

export async function deriveCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return toBase64Url(new Uint8Array(digest))
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    const [, payload] = token.split('.')
    if (!payload) return {}
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=')
    return JSON.parse(atob(padded)) as Record<string, unknown>
  } catch {
    return {}
  }
}

function computeInitials(fullName: string, email: string): string {
  const source = fullName.trim() || email.trim() || 'US'
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export async function fetchIdentityProfile(accessToken: string, idToken?: string): Promise<{
  user: SessionUser
  tenant: Tenant | null
  permissions: string[]
}> {
  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/identity/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    })
  } catch {
    throw new SessionApiError('No se pudo conectar con el servicio de identidad del backend.', 'service_unavailable')
  }

  if (response.status === 401) {
    throw new SessionApiError('Tu sesión expiró o el token no es válido.', 'unauthorized')
  }
  if (!response.ok) {
    throw new SessionApiError('No se pudo cargar el perfil de identidad.', 'unknown')
  }

  const me = (await response.json()) as IdentityMeResponse
  const claims = {
    ...decodeJwtPayload(accessToken),
    ...(idToken ? decodeJwtPayload(idToken) : {}),
  }

  const email = typeof claims['email'] === 'string' && claims['email'].trim() !== ''
    ? claims['email']
    : typeof claims['preferred_username'] === 'string'
      ? claims['preferred_username']
      : `actor-${me.actorId.slice(0, 8)}@erp.local`
  const fullName = typeof claims['name'] === 'string' && claims['name'].trim() !== ''
    ? claims['name']
    : email

  const activeTenant = me.tenants.find((t) => t.status === 'ACTIVE') ?? me.tenants[0] ?? null
  const tenant: Tenant | null = activeTenant
    ? {
        id: activeTenant.id,
        name: activeTenant.name?.trim() || `Organización ${activeTenant.id.slice(0, 8)}`,
        tier: activeTenant.status,
      }
    : null

  const permissions = activeTenant?.permissions ?? []

  setAuthSession({
    accessToken,
    idToken: idToken ?? null,
    tenantId: tenant?.id ?? null,
    actorId: me.actorId,
    permissions,
  })

  const user: SessionUser = {
    id: me.actorId,
    fullName,
    email,
    role: resolveRoleLabel(permissions),
    initials: computeInitials(fullName, email),
    tenantId: tenant?.id ?? '',
    tenantName: tenant?.name ?? 'Sin organización asignada',
    tenant: tenant ?? undefined,
    permissions,
  }

  return { user, tenant, permissions }
}

export async function startOidcLogin(idpHint?: string): Promise<void> {
  const { issuer, clientId } = getOidcConfig()
  if (!issuer || !clientId) {
    throw new SessionApiError('Configura VITE_OIDC_ISSUER y VITE_OIDC_CLIENT_ID para iniciar sesión.', 'service_unavailable')
  }

  let discovery: OidcDiscoveryDocument
  try {
    const response = await fetch(`${issuer}/.well-known/openid-configuration`)
    if (!response.ok) {
      throw new Error('OIDC discovery failed')
    }
    discovery = (await response.json()) as OidcDiscoveryDocument
  } catch {
    throw new SessionApiError('No se pudo contactar al proveedor OIDC (Keycloak).', 'service_unavailable')
  }

  const state = generateRandomUrlSafe(24)
  const codeVerifier = generateRandomUrlSafe(48)
  const codeChallenge = await deriveCodeChallenge(codeVerifier)
  const redirectUri = `${window.location.origin}/auth/callback`

  // Solo el estado efímero PKCE (sin tokens) se guarda brevemente durante la redirección OAuth2.
  const pending: PendingPkceState = {
    state,
    codeVerifier,
    redirectUri,
    tokenEndpoint: discovery.token_endpoint,
  }
  sessionStorage.setItem(PKCE_STORAGE_KEY, JSON.stringify(pending))

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'openid profile email',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: idpHint ? 'select_account' : 'login',
  })
  if (idpHint) {
    params.set('kc_idp_hint', idpHint)
  }

  window.location.assign(`${discovery.authorization_endpoint}?${params.toString()}`)
}

// SOLID: SRP — CIERRA LA SESIÓN SSO EN KEYCLOAK MEDIANTE END_SESSION_ENDPOINT.
export async function startOidcLogout(idTokenHint?: string | null): Promise<boolean> {
  if (!isOidcConfigured()) {
    return false
  }
  const { issuer, clientId } = getOidcConfig()
  let discovery: OidcDiscoveryDocument
  try {
    const response = await fetch(`${issuer}/.well-known/openid-configuration`)
    if (!response.ok) {
      return false
    }
    discovery = (await response.json()) as OidcDiscoveryDocument
  } catch {
    return false
  }

  if (!discovery.end_session_endpoint) {
    return false
  }

  const params = new URLSearchParams({
    client_id: clientId,
    post_logout_redirect_uri: `${window.location.origin}/login`,
  })
  if (idTokenHint && idTokenHint.trim() !== '') {
    params.set('id_token_hint', idTokenHint.trim())
  }

  window.location.assign(`${discovery.end_session_endpoint}?${params.toString()}`)
  return true
}

export async function completeOidcCallback(search: string): Promise<{
  user: SessionUser
  tenant: Tenant | null
}> {
  const params = new URLSearchParams(search)
  const error = params.get('error')
  if (error) {
    sessionStorage.removeItem(PKCE_STORAGE_KEY)
    throw new SessionApiError('El inicio de sesión fue cancelado o rechazado por el proveedor.', 'unauthorized')
  }

  const code = params.get('code')
  const state = params.get('state')
  const rawPending = sessionStorage.getItem(PKCE_STORAGE_KEY)
  sessionStorage.removeItem(PKCE_STORAGE_KEY)

  if (!code || !state || !rawPending) {
    throw new SessionApiError('Respuesta de autenticación incompleta o expirada.', 'unauthorized')
  }

  let pending: PendingPkceState
  try {
    pending = JSON.parse(rawPending) as PendingPkceState
  } catch {
    throw new SessionApiError('Estado PKCE inválido.', 'unauthorized')
  }

  if (pending.state !== state) {
    throw new SessionApiError('Validación de estado OIDC fallida.', 'unauthorized')
  }

  const { clientId } = getOidcConfig()
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: clientId,
    code,
    redirect_uri: pending.redirectUri,
    code_verifier: pending.codeVerifier,
  })

  let tokenResponse: Response
  try {
    tokenResponse = await fetch(pending.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })
  } catch {
    throw new SessionApiError('No se pudo intercambiar el código de autorización.', 'service_unavailable')
  }

  if (!tokenResponse.ok) {
    throw new SessionApiError('El proveedor rechazó el intercambio de token.', 'unauthorized')
  }

  const tokens = (await tokenResponse.json()) as TokenResponse
  if (!tokens.access_token) {
    throw new SessionApiError('No se recibió un token de acceso válido.', 'unauthorized')
  }

  const profile = await fetchIdentityProfile(tokens.access_token, tokens.id_token)
  return { user: profile.user, tenant: profile.tenant }
}

// SOLID: SRP — AUTENTICA CREDENCIALES DIRECTAMENTE CONTRA EL TOKEN ENDPOINT OIDC SIN DOBLE PANTALLA DE LOGIN.
export async function signInWithOidcCredentials(
  email: string,
  password: string,
): Promise<{ user: SessionUser; tenant: Tenant | null }> {
  const username = email.trim()
  if (!username || !password) {
    throw new SessionApiError('Ingresa tu correo electrónico y contraseña.', 'unauthorized')
  }

  const { issuer, clientId } = getOidcConfig()
  if (!issuer || !clientId) {
    throw new SessionApiError('Configura VITE_OIDC_ISSUER y VITE_OIDC_CLIENT_ID para iniciar sesión.', 'service_unavailable')
  }

  let discovery: OidcDiscoveryDocument
  try {
    const response = await fetch(`${issuer}/.well-known/openid-configuration`)
    if (!response.ok) {
      throw new Error('OIDC discovery failed')
    }
    discovery = (await response.json()) as OidcDiscoveryDocument
  } catch {
    throw new SessionApiError('No se pudo contactar al proveedor OIDC (Keycloak).', 'service_unavailable')
  }

  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: clientId,
    username,
    password,
    scope: 'openid profile email',
  })

  let tokenResponse: Response
  try {
    tokenResponse = await fetch(discovery.token_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })
  } catch {
    throw new SessionApiError('No se pudo conectar con el servicio de autenticación.', 'service_unavailable')
  }

  if (!tokenResponse.ok) {
    if (tokenResponse.status === 400 || tokenResponse.status === 401) {
      throw new SessionApiError('Correo electrónico o contraseña incorrectos.', 'unauthorized')
    }
    throw new SessionApiError('No se pudo iniciar sesión en este momento. Intenta nuevamente.', 'service_unavailable')
  }

  const tokens = (await tokenResponse.json()) as TokenResponse
  if (!tokens.access_token) {
    throw new SessionApiError('No se recibió un token de acceso válido.', 'unauthorized')
  }

  const profile = await fetchIdentityProfile(tokens.access_token, tokens.id_token)
  return { user: profile.user, tenant: profile.tenant }
}
