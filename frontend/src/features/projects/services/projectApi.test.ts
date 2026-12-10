import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectApiRepository } from './projectApi'
import { ProjectApiError } from './projectRepository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('ProjectApiRepository (HTTP con fetch simulado)', () => {
  const originalToken = import.meta.env.VITE_DEV_ACCESS_TOKEN
  const originalTenant = import.meta.env.VITE_DEV_TENANT_ID
  const originalBase = import.meta.env.VITE_API_BASE_URL
  let fetchMock: ReturnType<typeof vi.fn>
  let repo: ProjectApiRepository

  beforeEach(() => {
    import.meta.env.VITE_DEV_ACCESS_TOKEN = 'proj-jwt-token'
    import.meta.env.VITE_DEV_TENANT_ID = 'tnt-andina-001'
    import.meta.env.VITE_API_BASE_URL = ''
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    repo = new ProjectApiRepository()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    import.meta.env.VITE_DEV_ACCESS_TOKEN = originalToken
    import.meta.env.VITE_DEV_TENANT_ID = originalTenant
    import.meta.env.VITE_API_BASE_URL = originalBase
  })

  it('consulta y muta proyectos/tareas enviando solo cabeceras Authorization y X-Tenant-ID sin tenant_id en cuerpo/query', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 'prj-1',
            name: 'ERP Norte',
            description: null,
            startDate: '2026-11-01',
            endDate: null,
            createdAt: '2026-11-01T00:00:00Z',
            updatedAt: '2026-11-01T00:00:00Z',
          },
        ],
        page: 0,
        size: 5,
        hasNext: false,
      }),
    )

    const page = await repo.list({ search: 'ERP' }, 0)
    expect(page.items).toHaveLength(1)

    const [listUrl, listInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(listUrl).toContain('/api/v1/projects?')
    expect(listUrl).toContain('size=5')
    expect(listUrl).not.toContain('tenant_id')
    expect(listInit.headers).toMatchObject({
      Authorization: 'Bearer proj-jwt-token',
      'X-Tenant-ID': 'tnt-andina-001',
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        id: 'tsk-1',
        projectId: 'prj-1',
        title: 'Configurar catálogo',
        description: null,
        assigneeId: null,
        priority: 'HIGH',
        dueDate: null,
        status: 'IN_PROGRESS',
        createdAt: '2026-11-01T00:00:00Z',
        updatedAt: '2026-11-01T00:00:00Z',
      }),
    )

    const updated = await repo.updateTaskStatus('prj-1', 'tsk-1', 'IN_PROGRESS')
    expect(updated.status).toBe('IN_PROGRESS')
    const [, patchInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(JSON.parse(String(patchInit.body))).toEqual({ status: 'IN_PROGRESS' })
  })

  it('mapea errores HTTP (400, 401, 403, 404, 409, 500) y error de red a mensajes seguros', async () => {
    const cases: Array<{ status: number; body: unknown; expectedKind: ProjectApiError['kind'] }> = [
      { status: 400, body: { code: 'INVALID_REQUEST', detail: 'Hibernate ConstraintViolation' }, expectedKind: 'validation' },
      { status: 401, body: { message: 'Token signature invalid stack' }, expectedKind: 'unknown' },
      { status: 403, body: { message: 'AccessDeniedException at SecurityFilter' }, expectedKind: 'unknown' },
      { status: 404, body: { code: 'PROJECT_NOT_FOUND', sql: 'SELECT * FROM projects' }, expectedKind: 'not_found' },
      { status: 409, body: { code: 'INVALID_TASK_TRANSITION', detail: 'COMPLETED -> BLOCKED' }, expectedKind: 'conflict' },
      { status: 500, body: { message: 'NullPointerException at TaskService.java:88' }, expectedKind: 'unknown' },
    ]

    for (const c of cases) {
      fetchMock.mockResolvedValueOnce(jsonResponse(c.body, c.status))
      await expect(repo.list({}, 0)).rejects.toSatisfy((err: unknown) => {
        return (
          err instanceof ProjectApiError &&
          err.kind === c.expectedKind &&
          !err.message.includes('Hibernate') &&
          !err.message.includes('NullPointerException') &&
          !err.message.includes('AccessDeniedException') &&
          !err.message.includes('SELECT *')
        )
      })
    }

    fetchMock.mockRejectedValueOnce(new TypeError('Network failure'))
    await expect(repo.getById('prj-1')).rejects.toSatisfy((err: unknown) => {
      return err instanceof ProjectApiError && err.kind === 'service_unavailable' && !err.message.includes('Network failure')
    })
  })
})
