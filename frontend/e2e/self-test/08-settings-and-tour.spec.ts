// SOLID: SRP — PRUEBA E2E DE CONFIGURACIÓN FISCAL Y DEMO TOUR INTERACTIVO.

import { test, expect } from './fixtures'

test.describe('E2E — Configuración y Demo Tour', () => {
  test('actualiza datos de organización en Configuración y valida controles del Tour interactivo', async ({
    appPage,
  }) => {
    // 1. Settings (Read + Update)
    await appPage.locator('.app-sidebar__nav a[href="/settings"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /configuración/i })).toBeVisible()

    const phoneInput = appPage.locator('.org-tab input[type="tel"]')
    await expect(phoneInput).toBeVisible()
    const current = (await phoneInput.inputValue()).trim() || '022750100'
    const nextPhone = current.endsWith('9') ? `${current.slice(0, -1)}8` : `${current.slice(0, -1)}9`
    await phoneInput.fill(nextPhone)

    const saveBtn = appPage.locator('.org-tab__actions').getByRole('button', { name: /Guardar cambios/i })
    await expect(saveBtn).toBeEnabled()
    await saveBtn.click()
    await expect(phoneInput).toHaveValue(nextPhone)

    // 2. Demo Tour interactivo
    const tourIsland = appPage.getByRole('region', { name: /Control de modo tour/i })
    await expect(tourIsland).toBeVisible()
    const toggleBtn = tourIsland.getByRole('button', { name: /^Tour (ON|OFF)$/i })
    if ((await toggleBtn.textContent())?.includes('OFF')) {
      await toggleBtn.click()
    }

    await tourIsland.hover()
    await appPage.getByRole('button', { name: /Iniciar tour/i }).click()

    const tourDialog = appPage.getByRole('dialog')
    await expect(tourDialog).toBeVisible()
    await expect(tourDialog.getByText(/Etapa 1\//)).toBeVisible()

    await tourDialog.getByRole('button', { name: 'Siguiente' }).click()
    await expect(tourDialog.getByText(/Etapa 2\//)).toBeVisible()

    await tourDialog.getByRole('button', { name: 'Salir' }).click()
    await expect(tourDialog).not.toBeVisible()
  })
})
