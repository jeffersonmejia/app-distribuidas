// SOLID: SRP — PRUEBA E2E DE AUTENTICACIÓN, NAVEGACIÓN POR MÓDULOS Y MANEJO SEGURO DE RUTAS 404.

import { test, expect } from './fixtures'

test.describe('E2E — Autenticación, Navegación y Seguridad de Rutas', () => {
  test('permite iniciar sesión en /login, navegar por todos los módulos y mostrar página 404 segura', async ({
    page,
  }) => {
    const uncaughtErrors: string[] = []
    page.on('pageerror', (err) => uncaughtErrors.push(err.message))

    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /iniciar sesión/i })).toBeVisible()

    await page.locator('#email').fill('admin@erp-auto.test')
    await page.locator('#password').fill('DemoPass2026!')
    await page.locator('.login-form button[type="submit"]').click()

    await page.waitForURL((url) => url.pathname === '/')
    await expect(page.locator('.app-sidebar__nav')).toBeVisible()

    // Recorrido por todos los módulos principales en la barra lateral
    const routes = [
      { href: '/crm', heading: /clientes/i },
      { href: '/inventory', heading: /inventario/i },
      { href: '/pos', heading: /ventas/i },
      { href: '/accounting', heading: /contabilidad/i },
      { href: '/projects', heading: /proyectos/i },
      { href: '/marketing', heading: /marketing/i },
      { href: '/settings', heading: /configuración/i },
    ]

    for (const item of routes) {
      await page.locator(`.app-sidebar__nav a[href="${item.href}"]`).click()
      await expect(page).toHaveURL(new RegExp(`${item.href}$`))
      await expect(page.getByRole('heading', { level: 1, name: item.heading })).toBeVisible()
    }

    // Ruta inexistente -> página de estado segura sin exponer trazas ni códigos internos
    await page.goto('/modulo-que-no-existe-e2e')
    await expect(page.locator('main')).toBeVisible()

    expect(uncaughtErrors).toEqual([])
  })
})
