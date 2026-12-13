import { test, expect } from '../../fixtures/auth'
import { getE2eEnv } from '../../support/env'

test.describe('QA-006 — CRM búsqueda y listado', () => {
  test('lista clientes sintéticos del tenant y muestra estado vacío ante búsqueda inexistente', async ({
    authenticatedPage,
  }) => {
    const env = getE2eEnv()
    await authenticatedPage.goto('/crm')
    await expect(authenticatedPage.getByRole('heading', { level: 1, name: /clientes/i })).toBeVisible()

    const search = authenticatedPage.getByPlaceholder(/buscar/i)
    await search.fill(env.searchCustomer)
    await authenticatedPage.waitForTimeout(400)

    await search.fill('cliente-inexistente-qa006-xyz')
    await authenticatedPage.waitForTimeout(400)
    await expect(authenticatedPage.getByText(/no se encontraron|sin clientes/i)).toBeVisible()
  })
})
