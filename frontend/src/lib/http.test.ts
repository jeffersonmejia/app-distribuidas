import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiFetch, buildAuthHeaders } from './http'
import { clearAuthSession, getAuthSession, setAuthSession, subscribeUnauthorized } from './sessionStore'

describe('http client and in-memory sessionStore', () => {
  afterEach(() => {
    clearAuthSession()
    vi.restoreAllMocks()
  })

  it('injects Authorization and X-Tenant-ID from in-memory session', () => {
    setAuthSession({
      accessToken: 'jwt-in-memory',
      tenantId: '00000000-0000-4000-8000-000000000010',
      actorId: '00000000-0000-4000-8000-000000000001',
      permissions: ['crm:customers:read'],
    })

    const headers = buildAuthHeaders()
    expect(headers['Authorization']).toBe('Bearer jwt-in-memory')
    expect(headers['X-Tenant-ID']).toBe('00000000-0000-4000-8000-000000000010')
    expect(headers['Content-Type']).toBe('application/json')
  })

  it('clears in-memory session and notifies listeners on 401', async () => {
    setAuthSession({
      accessToken: 'expired-token',
      tenantId: '00000000-0000-4000-8000-000000000010',
    })
    const onUnauthorized = vi.fn()
    const unsubscribe = subscribeUnauthorized(onUnauthorized)

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))

    const response = await apiFetch('/api/v1/crm/customers')
    expect(response.status).toBe(401)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(getAuthSession().accessToken).toBeNull()
    expect(getAuthSession().tenantId).toBeNull()

    unsubscribe()
  })
})
