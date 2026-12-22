// SOLID: SRP — PRUEBA E2E DEL DASHBOARD EJECUTIVO Y TODAS SUS SUBSECCIONES ANALÍTICAS.

import { test, expect } from './fixtures'

test.describe('E2E — Dashboard y Analítica', () => {
  test('renderiza gráficos analíticos y permite cambiar entre todas las subsecciones sin errores', async ({
    appPage,
  }) => {
    await expect(appPage.locator('.dashboard-page')).toBeVisible()
    await expect(appPage.locator('.dashboard-analytics__grid')).toBeVisible()

    const tabs = appPage.locator('.module-tabs__list [role="tab"]')
    const count = await tabs.count()
    expect(count).toBeGreaterThanOrEqual(3)

    for (let i = 0; i < count; i += 1) {
      await tabs.nth(i).click()
      await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true')
      await expect(appPage.locator('.dashboard-page')).toBeVisible()
    }
  })
})
