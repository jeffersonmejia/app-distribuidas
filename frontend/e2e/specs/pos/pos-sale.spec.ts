import { test, expect } from '../../fixtures/auth'

test.describe('QA-006 — POS venta integrada (SEC-001-H2)', () => {
  test('registra venta con precio e IVA calculados en servidor y muestra confirmación', async ({
    authenticatedPage,
  }) => {
    await authenticatedPage.getByRole('link', { name: /ventas/i }).click()
    await expect(authenticatedPage.getByRole('heading', { level: 1, name: /ventas/i })).toBeVisible()
    await authenticatedPage.getByRole('button', { name: /nueva venta/i }).click()
    await expect(authenticatedPage.getByRole('heading', { level: 1, name: /nueva venta/i })).toBeVisible()

    const productSelect = authenticatedPage.getByLabel('Producto de inventario')
    await expect(productSelect).toBeVisible()
    const options = await productSelect.locator('option').all()
    expect(options.length).toBeGreaterThan(1)

    const firstProductValue = await options[1].getAttribute('value')
    expect(firstProductValue).toBeTruthy()
    await productSelect.selectOption(firstProductValue!)
    await authenticatedPage.getByRole('button', { name: 'Agregar producto' }).click()

    // SEC-001-H2: el formulario no permite editar precio unitario ni impuesto manualmente.
    await expect(authenticatedPage.getByLabel(/precio unitario/i)).toHaveCount(0)
    await expect(authenticatedPage.getByLabel(/impuesto por línea/i)).toHaveCount(0)

    await authenticatedPage.getByRole('button', { name: /confirmar venta/i }).click()
    await expect(authenticatedPage.getByRole('heading', { name: /venta confirmada/i })).toBeVisible()
  })
})
