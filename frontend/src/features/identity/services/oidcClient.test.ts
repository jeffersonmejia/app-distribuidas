import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, getAuthSession } from '../../../lib/sessionStore'
import {
  completeOidcCallback,
  deriveCodeChallenge,
  fetchIdentityProfile,
  signInWithOidcCredentials,
  startOidcLogin,
  startOidcLogout,
} from './oidcClient'
import { SessionApiRepository } from './sessionApi'

function fakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const body = btoa(JSON.stringify(payload))
  return `${header}.${body}.signature`
}

describe('OIDC PKCE client and SessionApiRepository', () => {
  afterEach(() => {
    clearAuthSession()
    sessionStorage.clear()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('derives an S256 base64url code_challenge', async () => {
    const challenge = await deriveCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')
    expect(challenge).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
  })

  it('hydrates in-memory session and active tenant from /api/v1/identity/me', async () => {
    const token = fakeJwt({
      sub: '00000000-0000-4000-8000-000000000001',
      email: 'admin@erp-local.test',
      name: 'Admin Local',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            actorId: '00000000-0000-4000-8000-000000000001',
            tenants: [
              {
                id: '00000000-0000-4000-8000-000000000010',
                status: 'ACTIVE',
                permissions: ['crm:customers:read', 'pos:sale:read'],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    const result = await fetchIdentityProfile(token)
    expect(result.user.email).toBe('admin@erp-local.test')
    expect(result.user.fullName).toBe('Admin Local')
    expect(result.tenant?.id).toBe('00000000-0000-4000-8000-000000000010')

    const stored = getAuthSession()
    expect(stored.accessToken).toBe(token)
    expect(stored.tenantId).toBe('00000000-0000-4000-8000-000000000010')
    expect(localStorage.length).toBe(0)
  })

  it('completes OIDC callback, removes ephemeral PKCE state, and hydrates SessionApiRepository', async () => {
    vi.stubEnv('VITE_OIDC_ISSUER', 'http://localhost:8090/realms/erp-local')
    vi.stubEnv('VITE_OIDC_CLIENT_ID', 'erp-frontend')

    const accessToken = fakeJwt({
      sub: '00000000-0000-4000-8000-000000000001',
      email: 'admin@erp-local.test',
      name: 'Admin Local',
    })

    sessionStorage.setItem(
      'erp_oidc_pkce_pending',
      JSON.stringify({
        state: 'state-123',
        codeVerifier: 'verifier-abc',
        redirectUri: 'http://localhost:5173/auth/callback',
        tokenEndpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/token',
      }),
    )

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: accessToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            actorId: '00000000-0000-4000-8000-000000000001',
            tenants: [
              {
                id: '00000000-0000-4000-8000-000000000010',
                status: 'ACTIVE',
                permissions: ['crm:customers:read'],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
    vi.stubGlobal('fetch', fetchMock)

    const repo = new SessionApiRepository()
    const user = await repo.completeOidcLogin('?code=auth-code-999&state=state-123')
    expect(user.id).toBe('00000000-0000-4000-8000-000000000001')
    expect(sessionStorage.getItem('erp_oidc_pkce_pending')).toBeNull()
    expect((await repo.getCurrentTenant())?.id).toBe('00000000-0000-4000-8000-000000000010')

    await repo.signOut()
    expect(getAuthSession().accessToken).toBeNull()
    expect(await repo.getCurrentUser()).toBeNull()
  })

  it('rejects OIDC callback when state mismatches', async () => {
    sessionStorage.setItem(
      'erp_oidc_pkce_pending',
      JSON.stringify({
        state: 'expected-state',
        codeVerifier: 'verifier-abc',
        redirectUri: 'http://localhost:5173/auth/callback',
        tokenEndpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/token',
      }),
    )

    await expect(completeOidcCallback('?code=abc&state=wrong-state')).rejects.toThrow(
      'Validación de estado OIDC fallida.',
    )
    expect(sessionStorage.getItem('erp_oidc_pkce_pending')).toBeNull()
  })

  it('sends prompt=login on standard login and prompt=select_account with federated IdP hint', async () => {
    vi.stubEnv('VITE_OIDC_ISSUER', 'http://localhost:8090/realms/erp-local')
    vi.stubEnv('VITE_OIDC_CLIENT_ID', 'erp-frontend')

    const assignMock = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, origin: 'http://localhost:5173', assign: assignMock },
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () =>
        new Response(
          JSON.stringify({
            authorization_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/auth',
            token_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/token',
            end_session_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/logout',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    await startOidcLogin()
    const standardUrl = new URL(assignMock.mock.calls[0][0] as string)
    expect(standardUrl.searchParams.get('prompt')).toBe('login')
    expect(standardUrl.searchParams.get('kc_idp_hint')).toBeNull()

    await startOidcLogin('microsoft')
    const federatedUrl = new URL(assignMock.mock.calls[1][0] as string)
    expect(federatedUrl.searchParams.get('prompt')).toBe('select_account')
    expect(federatedUrl.searchParams.get('kc_idp_hint')).toBe('microsoft')

    const loggedOut = await startOidcLogout('id-token-xyz')
    expect(loggedOut).toBe(true)
    const logoutUrl = new URL(assignMock.mock.calls[2][0] as string)
    expect(logoutUrl.pathname).toContain('/protocol/openid-connect/logout')
    expect(logoutUrl.searchParams.get('client_id')).toBe('erp-frontend')
    expect(logoutUrl.searchParams.get('id_token_hint')).toBe('id-token-xyz')
    expect(logoutUrl.searchParams.get('post_logout_redirect_uri')).toBe('http://localhost:5173/login')
  })

  it('authenticates directly with email/password against OIDC token endpoint without redirecting', async () => {
    vi.stubEnv('VITE_OIDC_ISSUER', 'http://localhost:8090/realms/erp-local')
    vi.stubEnv('VITE_OIDC_CLIENT_ID', 'erp-frontend')
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080')

    const token = fakeJwt({
      sub: 'c91c393f-b229-4aee-af1d-118187871c00',
      email: 'jefferson@admin.com',
      name: 'Jefferson Admin',
    })

    const fetchMock = vi.fn().mockImplementation(async (input: string) => {
      if (input.endsWith('/.well-known/openid-configuration')) {
        return new Response(
          JSON.stringify({
            authorization_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/auth',
            token_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/token',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (input.endsWith('/protocol/openid-connect/token')) {
        return new Response(JSON.stringify({ access_token: token, id_token: 'id-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(
        JSON.stringify({
          actorId: 'c91c393f-b229-4aee-af1d-118187871c00',
          tenants: [{ id: '00000000-0000-4000-8000-000000000010', name: 'Nexo ERP', status: 'ACTIVE', permissions: ['crm:customers:read'] }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    const repo = new SessionApiRepository()
    const user = await repo.signIn('jefferson@admin.com', 'Jefferson.12345678')
    expect(user.email).toBe('jefferson@admin.com')
    expect(getAuthSession().accessToken).toBe(token)

    await expect(signInWithOidcCredentials('', '')).rejects.toThrow('Ingresa tu correo electrónico y contraseña.')

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: string) => {
        if (input.endsWith('/.well-known/openid-configuration')) {
          return new Response(
            JSON.stringify({
              authorization_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/auth',
              token_endpoint: 'http://localhost:8090/realms/erp-local/protocol/openid-connect/token',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          )
        }
        return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 401 })
      }),
    )
    await expect(signInWithOidcCredentials('jefferson@admin.com', 'wrong')).rejects.toThrow(
      'Correo electrónico o contraseña incorrectos.',
    )
  })
})
