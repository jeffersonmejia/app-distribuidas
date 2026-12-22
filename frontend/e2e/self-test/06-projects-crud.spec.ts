// SOLID: SRP — PRUEBA E2E DE PROYECTOS Y TAREAS KANBAN (CREAR PROYECTO, CREAR TAREA Y CAMBIAR ESTADO).

import { test, expect } from './fixtures'

test.describe('E2E — Proyectos y Tablero Kanban', () => {
  test('crea un proyecto, abre su tablero, crea una tarea y actualiza su estado', async ({
    appPage,
  }) => {
    const tag = String(Date.now()).slice(-4)
    const projectName = `Proyecto E2E ${tag}`
    const taskTitle = `Tarea E2E ${tag}`

    await appPage.locator('.app-sidebar__nav a[href="/projects"]').click()
    await expect(appPage.getByRole('heading', { level: 1, name: /proyectos/i })).toBeVisible()

    // CREATE PROYECTO
    await appPage.getByRole('button', { name: /\+ Nuevo proyecto/i }).click()
    await appPage.locator('#project-name').fill(projectName)
    await appPage.locator('#project-description').fill('Proyecto automatizado E2E.')
    await appPage.locator('#project-start-date').fill('2026-12-20')
    await appPage.locator('#project-end-date').fill('2026-12-30')
    await appPage.getByRole('button', { name: /Guardar proyecto/i }).click()

    const search = appPage.getByPlaceholder(/buscar por nombre o descripción/i)
    await search.fill(projectName)
    await expect(appPage.getByText(projectName)).toBeVisible()

    // READ TABLERO
    await appPage.getByRole('button', { name: `Ver tablero de ${projectName}` }).click()
    await expect(appPage.getByRole('button', { name: /\+ Nueva tarea/i })).toBeVisible()

    // CREATE TAREA
    await appPage.getByRole('button', { name: /\+ Nueva tarea/i }).click()
    await appPage.locator('#task-title').fill(taskTitle)
    await appPage.locator('#task-description').fill('Tarea automatizada E2E.')
    await appPage.getByRole('button', { name: /Guardar tarea/i }).click()

    await expect(appPage.getByRole('heading', { name: taskTitle })).toBeVisible()

    // UPDATE ESTADO EN KANBAN
    const statusSelect = appPage.getByLabel(`Cambiar estado de ${taskTitle}`)
    await statusSelect.selectOption('IN_PROGRESS')
    await expect(statusSelect).toHaveValue('IN_PROGRESS')
  })
})
