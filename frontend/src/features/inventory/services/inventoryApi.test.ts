import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InventoryApiRepository } from './inventoryApi'
import { InventoryApiError } from './inventoryRepository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('InventoryApiRepository (HTTP con fetch simulado)', () => {
  const originalToken = import.meta.env.VITE_DEV_ACCESS_TOKEN
  const originalTenant = import.meta.env.VITE_DEV_TENANT_ID
  const originalBase = import.meta.env.VITE_API_BASE_URL
  let fetchMock: ReturnType<typeof vi.fn>
  let repo: InventoryApiRepository

  beforeEach(() => {
    import.meta.env.VITE_DEV_ACCESS_TOKEN = 'dev-jwt-token'
    import.meta.env.VITE_DEV_TENANT_ID = 'tnt-andina-001'
    import.meta.env.VITE_API_BASE_URL = ''
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    repo = new InventoryApiRepository()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    import.meta.env.VITE_DEV_ACCESS_TOKEN = originalToken
    import.meta.env.VITE_DEV_TENANT_ID = originalTenant
    import.meta.env.VITE_API_BASE_URL = originalBase
  })

  it('lista y crea productos enviando solo Authorization y X-Tenant-ID y convirtiendo centavos enteros', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 'prd-1',
            name: 'Cemento Portland',
            sku: 'MAT-001',
            category: 'Materiales',
            unit: 'saco',
            purchasePrice: '6.50',
            sellingPrice: '8.50',
            stock: '18',
            minStock: '10',
            status: 'available',
            createdAt: '2026-11-01T00:00:00Z',
            updatedAt: '2026-11-01T00:00:00Z',
          },
        ],
        page: 0,
        size: 5,
        hasNext: false,
      }),
    )

    const page = await repo.list({ search: 'Cemento' }, 0)
    expect(page.items[0].purchasePriceCents).toBe(650)
    expect(page.items[0].sellingPriceCents).toBe(850)

    const [listUrl, listInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(listUrl).toContain('size=5')
    expect(listUrl).not.toContain('tenant_id')
    expect(listInit.headers).toMatchObject({
      Authorization: 'Bearer dev-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        id: 'prd-2',
        name: 'Taladro Industrial',
        sku: 'HER-002',
        category: 'Herramientas',
        unit: 'unidad',
        purchasePrice: '85.00',
        sellingPrice: '120.00',
        stock: '5',
        minStock: '2',
        status: 'available',
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T00:00:00Z',
      }),
    )

    const created = await repo.create({
      name: 'Taladro Industrial',
      sku: 'HER-002',
      unit: 'unidad',
      category: 'Herramientas',
      purchasePriceCents: 8500,
      sellingPriceCents: 12000,
      stock: 5,
      minStock: 2,
    })
    expect(created.sellingPriceCents).toBe(12000)

    const [, postInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    const parsedBody = JSON.parse(String(postInit.body)) as Record<string, unknown>
    expect(parsedBody).not.toHaveProperty('tenant_id')
    expect(parsedBody).not.toHaveProperty('tenantId')
  })

  it('mapea errores HTTP (400, 401, 403, 404, 409 variantes, 500) y red a mensajes seguros sin filtrar trazas', async () => {
    const cases: Array<{ status: number; body: unknown; expectedKind: InventoryApiError['kind'] }> = [
      { status: 400, body: { code: 'INVALID_REQUEST', trace: 'java.lang.IllegalArgumentException at line 99' }, expectedKind: 'validation' },
      { status: 401, body: { code: 'UNAUTHORIZED', stack: 'JwtException secret' }, expectedKind: 'service_unavailable' },
      { status: 403, body: { code: 'FORBIDDEN', detail: 'ACL missing role_admin' }, expectedKind: 'service_unavailable' },
      { status: 404, body: { code: 'NOT_FOUND', sql: 'SELECT * FROM products' }, expectedKind: 'not_found' },
      { status: 409, body: { code: 'INSUFFICIENT_AVAILABILITY', raw: 'db_constraint_stock' }, expectedKind: 'insufficient_availability' },
      { status: 409, body: { code: 'UNIT_MISMATCH', raw: 'internal unit check' }, expectedKind: 'conflict' },
      { status: 409, body: { code: 'IDEMPOTENCY_CONFLICT', raw: 'pk_idempotency' }, expectedKind: 'conflict' },
      { status: 500, body: { message: 'NullPointerException at InventoryController.java:42' }, expectedKind: 'unknown' },
    ]

    for (const c of cases) {
      fetchMock.mockResolvedValueOnce(jsonResponse(c.body, c.status))
      await expect(repo.list({}, 0)).rejects.toSatisfy((err: unknown) => {
        return (
          err instanceof InventoryApiError &&
          err.kind === c.expectedKind &&
          !err.message.includes('NullPointerException') &&
          !err.message.includes('IllegalArgumentException') &&
          !err.message.includes('SELECT *') &&
          !err.message.includes('JwtException')
        )
      })
    }

    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(repo.list({}, 0)).rejects.toSatisfy((err: unknown) => {
      return err instanceof InventoryApiError && err.kind === 'service_unavailable' && !err.message.includes('Failed to fetch')
    })
  })
})
