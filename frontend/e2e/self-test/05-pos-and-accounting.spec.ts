// SOLID: SRP — PRUEBA E2E DE PUNTO DE VENTA (EMISIÓN Y DETALLE) Y CONTABILIDAD (PARTIDA DOBLE).

import { test, expect } from './fixtures'

test.describe('E2E — POS y Contabilidad', () => {
  test('emite una venta en POS, consulta su detalle y verifica asientos balanceados en Contabilidad', async ({
    appPage,
  }) => {
    // 1. POS
    await appPage.locator('.app-sidebar__nav a[href="/pos"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /ventas/i })).toBeVisible()

    // Abrir detalle de una venta existente
    await appPage.getByRole('button', { name: /Ver detalle/i }).first().click()
    await expect(appPage.getByRole('dialog')).toBeVisible()
    await appPage.keyboard.press('Escape')

    // Ir a Nueva venta y crear una venta completa
    await appPage.getByRole('button', { name: /\+ Nueva venta/i }).click()
    await expect(appPage.getByRole('heading', { level: 1, name: /Nueva venta/i })).toBeVisible()

    // Soporta tanto el formulario de contrato como el formulario completo mock
    const contractSelect = appPage.locator('select[aria-label="Producto de inventario"]')
    if (await contractSelect.isVisible().catch(() => false)) {
      const options = await contractSelect.locator('option').allTextContents()
      expect(options.length).toBeGreaterThan(1)
      await contractSelect.selectOption({ index: 1 })
      await appPage.getByRole('button', { name: /Agregar producto/i }).click()
      await appPage.getByRole('button', { name: /Confirmar venta/i }).click()
    } else {
      await appPage.getByLabel(/Buscar o ingresar cliente/i).fill('Cliente E2E POS')
      await appPage.getByLabel(/Cédula o RUC del cliente/i).fill('1790000001001')
      await appPage.getByRole('button', { name: /\+ Agregar producto/i }).first().click()
      const pickerDialog = appPage.getByRole('dialog', { name: /Seleccionar producto de inventario/i })
      await expect(pickerDialog).toBeVisible()
      await pickerDialog.getByRole('button', { name: /^Seleccionar /i }).first().click()
      await appPage.getByRole('button', { name: /Emitir venta|Confirmar venta|Guardar borrador/i }).first().click()
      await expect(appPage.getByText(/ha sido generado correctamente/i)).toBeVisible()
      await appPage.getByRole('button', { name: /Ver listado de ventas/i }).click()
    }

    await expect(appPage).toHaveURL(/\/pos$/)

    // 2. Contabilidad
    await appPage.locator('.app-sidebar__nav a[href="/accounting"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /contabilidad/i })).toBeVisible()

    await appPage.getByRole('button', { name: /Ver detalle/i }).first().click()
    await expect(appPage.locator('.accounting-entry-drawer__balance')).toContainText(/balanceado/i)
    await appPage.keyboard.press('Escape')

    await appPage.getByRole('tab', { name: /^Resumen$/i }).click()
    await expect(appPage.locator('.accounting-page__metrics')).toBeVisible()
  })
})
