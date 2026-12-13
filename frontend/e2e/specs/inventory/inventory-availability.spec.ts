import { test, expect } from '../../fixtures/auth'
import { getE2eEnv } from '../../support/env'

test.describe('QA-006 — Inventario consulta y disponibilidad', () => {
  test('consulta productos sintéticos y muestra su disponibilidad en tabla', async ({
    authenticatedPage,
  }) => {
    const env = getE2eEnv()
    await authenticatedPage.goto('/inventory')
    await expect(authenticatedPage.getByRole('heading', { level: 1, name: /inventario/i })).toBeVisible()

    const search = authenticatedPage.getByPlaceholder(/buscar/i)
    await search.fill(env.searchProduct)
    await authenticatedPage.waitForTimeout(400)
    await expect(authenticatedPage.getByRole('table')).toBeVisible()
  })
})
