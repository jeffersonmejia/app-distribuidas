import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PosApiRepository } from './posApi'
import { PosApiError } from './posRepository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('PosApiRepository (HTTP con fetch simulado)', () => {
  const originalToken = import.meta.env.VITE_DEV_ACCESS_TOKEN
  const originalTenant = import.meta.env.VITE_DEV_TENANT_ID
  const originalBase = import.meta.env.VITE_API_BASE_URL
  let fetchMock: ReturnType<typeof vi.fn>
  let repo: PosApiRepository

  beforeEach(() => {
    import.meta.env.VITE_DEV_ACCESS_TOKEN = 'pos-jwt-token'
    import.meta.env.VITE_DEV_TENANT_ID = 'tnt-andina-001'
    import.meta.env.VITE_API_BASE_URL = ''
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    repo = new PosApiRepository()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    import.meta.env.VITE_DEV_ACCESS_TOKEN = originalToken
    import.meta.env.VITE_DEV_TENANT_ID = originalTenant
    import.meta.env.VITE_API_BASE_URL = originalBase
  })

  it('lista y confirma ventas enviando solo cabeceras Authorization y X-Tenant-ID con importes en centavos', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            saleId: 'sale-uuid-1',
            movementId: 'mov-uuid-1',
            createdAt: '2026-11-20T10:00:00Z',
            lines: [
              {
                productId: 'prd-1',
                unit: 'unidad',
                quantity: '2',
                unitPrice: '8.50',
                netAmount: '17.00',
                taxAmount: '2.55',
              },
            ],
          },
        ],
        page: 0,
        size: 5,
        hasNext: false,
      }),
    )

    const page = await repo.list({}, 0)
    expect(page.items[0].totalCents).toBe(1955)
    expect(page.items[0].lines[0].unitPriceCents).toBe(850)
    expect(page.items[0].lines[0].subtotalCents).toBe(1700)
    expect(page.items[0].lines[0].taxAmountCents).toBe(255)

    const [listUrl, listInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(listUrl).toContain('size=5')
    expect(listUrl).not.toContain('tenant_id')
    expect(listInit.headers).toMatchObject({
      Authorization: 'Bearer pos-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        saleId: 'sale-uuid-2',
        movementId: 'mov-uuid-2',
        createdAt: '2026-11-20T10:05:00Z',
        lines: [
          {
            productId: 'prd-1',
            unit: 'unidad',
            quantity: '1',
            unitPrice: '10.00',
            netAmount: '10.00',
            taxAmount: '1.50',
          },
        ],
      }),
    )

    const created = await repo.createFromContract({
      saleId: 'sale-uuid-2',
      lines: [
        {
          productId: 'prd-1',
          unit: 'unidad',
          quantity: '1',
        },
      ],
    })
    expect(created.saleId).toBe('sale-uuid-2')

    const [, postInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    const parsedBody = JSON.parse(String(postInit.body)) as Record<string, unknown>
    expect(parsedBody).not.toHaveProperty('tenant_id')
    expect(parsedBody).not.toHaveProperty('tenantId')
  })

  it('mapea errores HTTP (400 INVALID_REQUEST, 401, 403, 404, 409 variantes, 500) y red a errores seguros', async () => {
    const cases: Array<{ status: number; body: unknown; expectedKind: PosApiError['kind'] }> = [
      { status: 400, body: { code: 'INVALID_REQUEST', detail: 'Decimal overflow stack' }, expectedKind: 'validation' },
      { status: 401, body: { code: 'UNAUTHORIZED', stack: 'Bearer expired' }, expectedKind: 'unknown' },
      { status: 403, body: { code: 'FORBIDDEN', detail: 'Missing role_pos' }, expectedKind: 'unknown' },
      { status: 404, body: { code: 'SALE_NOT_FOUND', sql: 'SELECT * FROM sales' }, expectedKind: 'not_found' },
      { status: 409, body: { code: 'INSUFFICIENT_AVAILABILITY', detail: 'stock_check_failed' }, expectedKind: 'insufficient_availability' },
      { status: 409, body: { code: 'UNIT_MISMATCH', detail: 'kg != unidad' }, expectedKind: 'conflict' },
      { status: 409, body: { code: 'IDEMPOTENCY_CONFLICT', detail: 'duplicate saleId' }, expectedKind: 'conflict' },
      { status: 500, body: { message: 'PSQLException: connection refused at pg:5432' }, expectedKind: 'unknown' },
    ]

    for (const c of cases) {
      fetchMock.mockResolvedValueOnce(jsonResponse(c.body, c.status))
      await expect(
        repo.createFromContract({ saleId: 's-1', lines: [] }),
      ).rejects.toSatisfy((err: unknown) => {
        return (
          err instanceof PosApiError &&
          err.kind === c.expectedKind &&
          !err.message.includes('PSQLException') &&
          !err.message.includes('Decimal overflow') &&
          !err.message.includes('SELECT *') &&
          !err.message.includes('stock_check_failed')
        )
      })
    }

    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(repo.getById('s-1')).rejects.toSatisfy((err: unknown) => {
      return err instanceof PosApiError && err.kind === 'service_unavailable' && !err.message.includes('ECONNREFUSED')
    })
  })

  it('consulta las métricas mensuales agregadas desde /api/v1/pos/sales/metrics sin paginar en memoria', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        salesCountThisMonth: 13794,
        totalAmountThisMonth: '158631.00',
      }),
    )

    const metrics = await repo.getMetrics()
    expect(metrics.totalSalesThisMonthCents).toBe(15863100)
    expect(metrics.countByStatus.confirmed).toBe(13794)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/v1/pos/sales/metrics')
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer pos-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })
  })
})
