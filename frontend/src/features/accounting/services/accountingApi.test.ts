import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AccountingApiRepository } from './accountingApi'
import { AccountingApiError } from './accountingRepository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('AccountingApiRepository (HTTP con fetch simulado)', () => {
  const originalToken = import.meta.env.VITE_DEV_ACCESS_TOKEN
  const originalTenant = import.meta.env.VITE_DEV_TENANT_ID
  const originalBase = import.meta.env.VITE_API_BASE_URL
  let fetchMock: ReturnType<typeof vi.fn>
  let repo: AccountingApiRepository

  beforeEach(() => {
    import.meta.env.VITE_DEV_ACCESS_TOKEN = 'acc-jwt-token'
    import.meta.env.VITE_DEV_TENANT_ID = 'tnt-andina-001'
    import.meta.env.VITE_API_BASE_URL = ''
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    repo = new AccountingApiRepository()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    import.meta.env.VITE_DEV_ACCESS_TOKEN = originalToken
    import.meta.env.VITE_DEV_TENANT_ID = originalTenant
    import.meta.env.VITE_API_BASE_URL = originalBase
  })

  it('consulta asientos y resumen en centavos enviando solo Authorization y X-Tenant-ID sin tenant_id en query', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 'ent-1',
            saleId: 'AS-2026-001',
            reversalId: null,
            originalId: null,
            createdAt: '2026-11-20',
            movements: [
              { account: 'CASH_BANK', side: 'DEBIT', amount: '115.00' },
              { account: 'SALES', side: 'CREDIT', amount: '100.00' },
              { account: 'TAX_PAYABLE', side: 'CREDIT', amount: '15.00' },
            ],
          },
        ],
        page: 0,
        size: 5,
        hasNext: false,
      }),
    )

    const page = await repo.listEntries({ period: '2026-11' }, 0)
    expect(page.items[0].lines).toHaveLength(3)
    expect(page.items[0].lines[0]).toMatchObject({ accountName: 'Caja/Bancos', debitCents: 11500, creditCents: 0 })
    expect(page.items[0].lines[1]).toMatchObject({ accountName: 'Ventas', debitCents: 0, creditCents: 10000 })
    expect(page.items[0].lines[2]).toMatchObject({ accountName: 'Impuestos por pagar', debitCents: 0, creditCents: 1500 })

    const [listUrl, listInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(listUrl).toContain('/api/v1/accounting/entries?')
    expect(listUrl).toContain('size=5')
    expect(listUrl).toContain('period=2026-11')
    expect(listUrl).not.toContain('tenant_id')
    expect(listInit.headers).toMatchObject({
      Authorization: 'Bearer acc-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ totalEntries: 4, totalDebit: '450.00', totalCredit: '450.00' }),
    )
    const summary = await repo.getSummary()
    expect(summary).toEqual({ totalEntries: 4, totalDebitCents: 45000, totalCreditCents: 45000 })
  })

  it('mapea errores HTTP (400, 401, 403, 404, 409, 500) y red a mensajes seguros sin filtrar errores internos', async () => {
    const cases: Array<{ status: number; body: unknown; expectedKind: AccountingApiError['kind'] }> = [
      { status: 400, body: { code: 'INVALID_REQUEST', detail: 'Invalid period SQL syntax' }, expectedKind: 'validation' },
      { status: 401, body: { message: 'JWT signature exception' }, expectedKind: 'unknown' },
      { status: 403, body: { message: 'Missing accounting:read' }, expectedKind: 'unknown' },
      { status: 404, body: { code: 'ENTRY_NOT_FOUND', sql: 'SELECT * FROM journal_entries' }, expectedKind: 'not_found' },
      { status: 409, body: { code: 'CONFLICT', detail: 'OptimisticLockingFailureException' }, expectedKind: 'unknown' },
      { status: 500, body: { message: 'PSQLException: database accounting_db crashed' }, expectedKind: 'unknown' },
    ]

    for (const c of cases) {
      fetchMock.mockResolvedValueOnce(jsonResponse(c.body, c.status))
      await expect(repo.listEntries({}, 0)).rejects.toSatisfy((err: unknown) => {
        return (
          err instanceof AccountingApiError &&
          err.kind === c.expectedKind &&
          !err.message.includes('PSQLException') &&
          !err.message.includes('OptimisticLocking') &&
          !err.message.includes('SELECT *') &&
          !err.message.includes('JWT signature')
        )
      })
    }

    fetchMock.mockRejectedValueOnce(new TypeError('Socket hang up'))
    await expect(repo.getEntry('ent-1')).rejects.toSatisfy((err: unknown) => {
      return err instanceof AccountingApiError && err.kind === 'service_unavailable' && !err.message.includes('Socket hang up')
    })
  })
})
