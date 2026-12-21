// SOLID: SRP — PRUEBA E2E DEL CICLO CRUD COMPLETO EN EL MÓDULO CRM (CLIENTES).

import { test, expect } from './fixtures'

test.describe('E2E — CRM (CRUD completo de clientes)', () => {
  test('crea, consulta detalle, edita, busca y desactiva un cliente con confirmación', async ({
    appPage,
  }) => {
    const tag = String(Date.now()).slice(-4)
    const fullName = `Cliente E2E ${tag}`
    const editedName = `Cliente E2E ${tag} Actualizado`
    const cedula = `172056${tag}`

    await appPage.locator('.app-sidebar__nav a[href="/crm"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /clientes/i })).toBeVisible()

    // CREATE
    await appPage.getByRole('button', { name: /\+ Nuevo cliente/i }).click()
    await appPage.locator('input[name="fullName"]').fill(fullName)
    await appPage.locator('input[name="cedula"]').fill(cedula)
    await appPage.locator('input[name="email"]').fill(`e2e.${tag}@empresa.ec`)
    await appPage.locator('input[name="phone"]').fill(`099812${tag}`)
    await appPage.getByRole('button', { name: /^Guardar$/i }).click()

    const search = appPage.getByPlaceholder(/buscar por nombre, cédula o correo/i)
    await search.fill(fullName)
    await expect(appPage.getByText(fullName)).toBeVisible()

    // READ (Ver detalle)
    const createdRow = appPage.locator('tbody tr', { hasText: fullName }).first()
    await createdRow.locator('button.customer-actions-menu__trigger').click()
    await appPage.getByRole('menuitem', { name: /Ver detalle/i }).click()
    await expect(appPage.getByRole('dialog')).toBeVisible()
    await appPage.keyboard.press('Escape')

    // UPDATE (Editar)
    await createdRow.locator('button.customer-actions-menu__trigger').click()
    await appPage.getByRole('menuitem', { name: /^Editar$/i }).click()
    await appPage.locator('input[name="fullName"]').fill(editedName)
    await appPage.getByRole('button', { name: /^Guardar$/i }).click()
    await expect(appPage.getByText(editedName)).toBeVisible()

    // DELETE LÓGICO (Desactivar + confirmación)
    const editedRow = appPage.locator('tbody tr', { hasText: editedName }).first()
    await editedRow.locator('button.customer-actions-menu__trigger').click()
    await appPage.getByRole('menuitem', { name: /^Desactivar$/i }).click()
    const confirmDialog = appPage.getByRole('alertdialog')
    await expect(confirmDialog).toBeVisible()
    await confirmDialog.getByRole('button', { name: /^Desactivar$/i }).click()

    // Verifica que aparece en la pestaña Inactivos
    await appPage.getByRole('tab', { name: /Inactivos/i }).click()
    await expect(appPage.getByText(editedName)).toBeVisible()
  })
})
