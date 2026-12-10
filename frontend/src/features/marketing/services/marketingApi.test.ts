import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MarketingApiRepository } from './marketingApi'
import { MarketingApiError } from './marketingRepository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('MarketingApiRepository (HTTP con fetch simulado)', () => {
  const originalToken = import.meta.env.VITE_DEV_ACCESS_TOKEN
  const originalTenant = import.meta.env.VITE_DEV_TENANT_ID
  const originalBase = import.meta.env.VITE_API_BASE_URL
  let fetchMock: ReturnType<typeof vi.fn>
  let repo: MarketingApiRepository

  beforeEach(() => {
    import.meta.env.VITE_DEV_ACCESS_TOKEN = 'mkt-jwt-token'
    import.meta.env.VITE_DEV_TENANT_ID = 'tnt-andina-001'
    import.meta.env.VITE_API_BASE_URL = ''
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    repo = new MarketingApiRepository()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    import.meta.env.VITE_DEV_ACCESS_TOKEN = originalToken
    import.meta.env.VITE_DEV_TENANT_ID = originalTenant
    import.meta.env.VITE_API_BASE_URL = originalBase
  })

  it('lista campañas y ejecuta envío manual con Authorization y X-Tenant-ID únicamente', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 'cmp-1',
            name: 'Campaña Q4',
            description: 'Lanzamiento',
            startDate: '2026-11-01',
            endDate: '2026-11-30',
            status: 'ACTIVE',
            createdAt: '2026-11-01T00:00:00Z',
            updatedAt: '2026-11-01T00:00:00Z',
          },
        ],
        page: 0,
        size: 5,
        hasNext: false,
      }),
    )

    const page = await repo.listCampaigns({ status: 'ACTIVE' }, 0)
    expect(page.items).toHaveLength(1)

    const [listUrl, listInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(listUrl).toContain('/api/v1/marketing/campaigns?')
    expect(listUrl).toContain('size=5')
    expect(listUrl).not.toContain('tenant_id')
    expect(listInit.headers).toMatchObject({
      Authorization: 'Bearer mkt-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })

    fetchMock.mockResolvedValueOnce(jsonResponse({ sent: 2, failed: 0, remainingToday: 18 }))
    const res = await repo.sendManual('cmp-1', 'tpl-001')
    expect(res.remainingToday).toBe(18)

    const [, postInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(JSON.parse(String(postInit.body))).toEqual({ templateId: 'tpl-001' })
  })

  it('mapea errores HTTP (400, 401, 403, 404, 409, 500) y red a mensajes seguros sin trazas del servidor', async () => {
    const cases: Array<{ status: number; body: unknown; expectedKind: MarketingApiError['kind'] }> = [
      { status: 400, body: { code: 'INVALID_REQUEST', detail: 'Spring BindException stack' }, expectedKind: 'validation' },
      { status: 401, body: { message: 'Unauthorized JWT expired' }, expectedKind: 'unknown' },
      { status: 403, body: { message: 'Forbidden missing mkt:send' }, expectedKind: 'unknown' },
      { status: 404, body: { code: 'CAMPAIGN_NOT_FOUND', sql: 'SELECT * FROM campaigns' }, expectedKind: 'not_found' },
      { status: 409, body: { code: 'DAILY_LIMIT_REACHED', detail: 'smtp_quota_exceeded_trace' }, expectedKind: 'conflict' },
      { status: 500, body: { message: 'MailSendException: smtp.gmail.com auth failed' }, expectedKind: 'unknown' },
    ]

    for (const c of cases) {
      fetchMock.mockResolvedValueOnce(jsonResponse(c.body, c.status))
      await expect(repo.sendManual('cmp-1', 'tpl-001')).rejects.toSatisfy((err: unknown) => {
        return (
          err instanceof MarketingApiError &&
          err.kind === c.expectedKind &&
          !err.message.includes('MailSendException') &&
          !err.message.includes('Spring BindException') &&
          !err.message.includes('SELECT *') &&
          !err.message.includes('smtp.gmail.com')
        )
      })
    }

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(repo.listCampaigns({}, 0)).rejects.toSatisfy((err: unknown) => {
      return err instanceof MarketingApiError && err.kind === 'service_unavailable' && !err.message.includes('Failed to fetch')
    })
  })
})
