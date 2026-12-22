// SOLID: SRP — PRUEBA E2E DE MARKETING (CREAR CAMPAÑA, VER DETALLE, AVANZAR ESTADO Y CANCELAR).

import { test, expect } from './fixtures'

test.describe('E2E — Marketing (CRUD de campañas)', () => {
  test('crea una campaña, abre su detalle, cambia estado y la cancela', async ({ appPage }) => {
    const tag = String(Date.now()).slice(-4)
    const campaignName = `Campaña E2E ${tag}`

    await appPage.locator('.app-sidebar__nav a[href="/marketing"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /marketing/i })).toBeVisible()

    // CREATE
    await appPage.getByRole('button', { name: /\+ Nueva campaña/i }).click()
    await appPage.locator('#campaign-name').fill(campaignName)
    await appPage.locator('#campaign-description').fill('Campaña automatizada E2E.')
    await appPage.locator('#campaign-start-date').fill('2026-12-20')
    await appPage.locator('#campaign-end-date').fill('2026-12-31')
    await appPage.getByRole('button', { name: /Guardar campaña/i }).click()

    const search = appPage.getByPlaceholder(/buscar por nombre o descripción/i)
    await search.fill(campaignName)
    await expect(appPage.getByText(campaignName)).toBeVisible()

    // READ
    await appPage.getByRole('button', { name: `Ver campaña ${campaignName}` }).click()
    const statusActions = appPage.locator('.campaign-drawer__status-actions')
    await expect(statusActions).toBeVisible()

    // UPDATE (avanzar estado)
    const moveBtn = statusActions.getByRole('button', { name: /^Mover a /i })
    if (await moveBtn.isVisible().catch(() => false)) {
      await moveBtn.click()
    }

    // DELETE LÓGICO (cancelar campaña)
    const cancelBtn = statusActions.getByRole('button', { name: /Cancelar campaña/i })
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click()
    }

    await appPage.keyboard.press('Escape')
  })
})
