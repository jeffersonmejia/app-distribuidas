// SOLID: SRP — FIXTURE AUTÓNOMA E2E QUE GARANTIZA CERO ERRORES DE EJECUCIÓN NO CAPTURADOS EN CADA RECORRIDO.

import { test as base, expect, type Page } from '@playwright/test'

export const test = base.extend<{ appPage: Page }>({
  appPage: async ({ page }, provide) => {
    const uncaughtErrors: string[] = []
    page.on('pageerror', (err) => {
      uncaughtErrors.push(err.message)
    })

    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()
    await provide(page)

    expect(uncaughtErrors, `Errores no capturados en navegador: ${uncaughtErrors.join('; ')}`).toEqual([])
  },
})

export { expect }
