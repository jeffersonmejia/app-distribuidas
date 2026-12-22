// SOLID: SRP — PRUEBA E2E DE CREACIÓN ATÓMICA, DISPONIBILIDAD E INDICADORES EN INVENTARIO.

import { test, expect } from './fixtures'

test.describe('E2E — Inventario (Catálogo, Stock e Indicadores)', () => {
  test('crea un producto con stock inicial, consulta disponibilidad y revisa indicadores', async ({
    appPage,
  }) => {
    const tag = String(Date.now()).slice(-4)
    const productName = `Taladro E2E ${tag}`
    const sku = `E2E-${tag}`

    await appPage.locator('.app-sidebar__nav a[href="/inventory"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /inventario/i })).toBeVisible()

    // CREATE
    await appPage.getByRole('button', { name: /\+ Nuevo producto/i }).click()
    await appPage.locator('#product-name').fill(productName)
    await appPage.locator('#product-sku').fill(sku)
    await appPage.locator('#product-unit').fill('unidad')
    await appPage.locator('#product-description').fill('Producto sintético para prueba E2E.')
    await appPage.locator('#product-purchase-price').fill('15.00')
    await appPage.locator('#product-selling-price').fill('29.90')
    await appPage.locator('#product-initial-stock').fill('30')
    await appPage.locator('#product-min-stock').fill('5')
    await appPage.getByRole('button', { name: /Guardar producto/i }).click()

    const search = appPage.getByPlaceholder(/buscar por nombre, SKU o categoría/i)
    await search.fill(sku)
    await expect(appPage.getByText(productName)).toBeVisible()

    // READ (Ver disponibilidad)
    const row = appPage.locator('tbody tr', { hasText: productName }).first()
    await row.locator('button.product-actions-menu__trigger').click()
    await appPage.getByRole('menuitem', { name: /Ver disponibilidad/i }).click()
    await appPage.keyboard.press('Escape')

    // Pestaña Indicadores
    await appPage.getByRole('tab', { name: /Indicadores/i }).click()
    await expect(appPage.locator('.inventory-page__metrics')).toBeVisible()
  })
})
