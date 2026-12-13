import { test, expect } from '../../fixtures/auth'
import { getE2eEnv } from '../../support/env'

test.describe('QA-006 — CRM búsqueda y listado', () => {
  test('lista clientes sintéticos del tenant y muestra estado vacío ante búsqueda inexistente', async ({
    authenticatedPage,
  }) => {
    const env = getE2eEnv()
    await authenticatedPage.getByRole('link', { name: 'Clientes', exact: true }).click()
    await expect(authenticatedPage.getByRole('heading', { level: 1, name: /clientes/i })).toBeVisible()

    const search = authenticatedPage.getByPlaceholder(/buscar por nombre, cédula o correo/i)
    await search.fill(env.searchCustomer)
    await expect(authenticatedPage.getByText('Cliente Sintetico QA')).toBeVisible()

    await search.fill('cliente-inexistente-qa006-xyz')
    await expect(authenticatedPage.getByRole('heading', { name: 'Sin clientes' })).toBeVisible()
  })
})
