import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearAuthSession, getAuthSession } from '../../../lib/sessionStore'
import { completeOidcCallback, deriveCodeChallenge, fetchIdentityProfile } from './oidcClient'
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
})
