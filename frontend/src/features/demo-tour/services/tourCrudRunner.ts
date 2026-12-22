// SOLID: SRP — EJECUTA LOS FLUJOS CRUD EN VIVO SOBRE LA INTERFAZ DE CADA MÓDULO DURANTE EL TOUR.

import type { TourActionType } from '../types/tour'

export interface TourCrudRunnerContext {
  isActive: () => boolean
  focusElement: (el: HTMLElement | null) => Promise<void>
  onStatus: (status: string | null) => void
  syncBoxes: () => void
  stepDurationMs: number
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function setNativeControlValue(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value')
  descriptor?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

async function waitForElement<T extends HTMLElement>(
  selector: string,
  timeoutMs: number,
  isActive: () => boolean,
): Promise<T | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!isActive()) return null
    const el = document.querySelector<T>(selector)
    if (el && isVisible(el)) return el
    await sleep(80)
  }
  return document.querySelector<T>(selector)
}

async function waitForButtonByText(
  pattern: RegExp,
  timeoutMs: number,
  isActive: () => boolean,
  rootSelector?: string,
): Promise<HTMLButtonElement | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!isActive()) return null
    const root: ParentNode = rootSelector
      ? document.querySelector(rootSelector) ?? document
      : document
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'))
    const match = buttons.find((btn) => {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return false
      const label = `${btn.textContent ?? ''} ${btn.getAttribute('aria-label') ?? ''}`.trim()
      return pattern.test(label)
    })
    if (match) return match
    await sleep(80)
  }
  return null
}

async function waitForCondition(
  predicate: () => boolean,
  timeoutMs: number,
  isActive: () => boolean,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!isActive()) return false
    if (predicate()) return true
    await sleep(80)
  }
  return predicate()
}

async function typeField(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  value: string,
  ctx: TourCrudRunnerContext,
  charMs: number,
): Promise<void> {
  if (!el || !ctx.isActive()) return
  await ctx.focusElement(el)
  if (!ctx.isActive()) return
  el.focus()
  setNativeControlValue(el, '')
  if (charMs <= 0 || value.length > 36) {
    setNativeControlValue(el, value)
    await sleep(140)
    return
  }
  for (let i = 1; i <= value.length; i += 1) {
    if (!ctx.isActive()) return
    setNativeControlValue(el, value.slice(0, i))
    await sleep(charMs)
  }
}

async function selectValue(
  el: HTMLSelectElement | null,
  value: string,
  ctx: TourCrudRunnerContext,
): Promise<void> {
  if (!el || !ctx.isActive()) return
  await ctx.focusElement(el)
  if (!ctx.isActive()) return
  el.focus()
  setNativeControlValue(el, value)
  await sleep(220)
}

async function clickControl(
  el: HTMLElement | null,
  ctx: TourCrudRunnerContext,
  pauseAfterMs = 260,
): Promise<boolean> {
  if (!el || !ctx.isActive()) return false
  await ctx.focusElement(el)
  if (!ctx.isActive()) return false
  el.click()
  await sleep(pauseAfterMs)
  return ctx.isActive()
}

async function closeAnyOpenDrawer(ctx: TourCrudRunnerContext): Promise<void> {
  if (!ctx.isActive()) return
  const closeBtn =
    document.querySelector<HTMLButtonElement>('.drawer__close-btn, button[aria-label="Cerrar panel"], button[aria-label="Cerrar"]') ??
    (await waitForButtonByText(/^Cerrar$/i, 300, ctx.isActive, '.drawer, [role="dialog"]'))
  if (closeBtn) {
    await clickControl(closeBtn, ctx, 240)
    return
  }
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await sleep(200)
}

function makeTourTag(): string {
  return String(Date.now()).slice(-4)
}

function getTiming(stepDurationMs: number): { charMs: number; pauseMs: number } {
  if (stepDurationMs <= 2000) return { charMs: 0, pauseMs: 10 }
  if (stepDurationMs <= 12000) return { charMs: 28, pauseMs: 560 }
  if (stepDurationMs <= 22000) return { charMs: 38, pauseMs: 760 }
  return { charMs: 46, pauseMs: 920 }
}

function findRowTriggerByText(rowText: string, triggerSelector: string): HTMLButtonElement | null {
  const rows = Array.from(document.querySelectorAll<HTMLTableRowElement>('tbody tr'))
  const targetRow = rows.find((row) => (row.textContent ?? '').includes(rowText))
  if (targetRow) {
    return targetRow.querySelector<HTMLButtonElement>(triggerSelector)
  }
  return document.querySelector<HTMLButtonElement>(triggerSelector)
}

async function runCrmCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)
  const tag = makeTourTag()
  const customerName = `Cliente Tour ${tag}`
  const editedName = `Cliente Tour ${tag} Editado`
  const cedula = `172056${tag}`

  ctx.onStatus('CRUD CRM · 1/4 Creando cliente')
  const createBtn = await waitForButtonByText(/\+ Nuevo cliente/i, 3500, ctx.isActive)
  if (!(await clickControl(createBtn, ctx, pauseMs))) return

  const fullNameInput = await waitForElement<HTMLInputElement>('input[name="fullName"]', 2500, ctx.isActive)
  if (!fullNameInput) return
  await typeField(fullNameInput, customerName, ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('input[name="cedula"]'), cedula, ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('input[name="email"]'), `tour.${tag}@erp.ec`, ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('input[name="phone"]'), `099812${tag}`, ctx, charMs)

  const saveBtn = await waitForButtonByText(/^Guardar$/i, 2000, ctx.isActive)
  if (!(await clickControl(saveBtn, ctx, pauseMs))) return
  await waitForCondition(() => !document.querySelector('input[name="fullName"]'), 4000, ctx.isActive)
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD CRM · 2/4 Consultando detalle')
  const readTrigger = findRowTriggerByText(customerName, 'button.customer-actions-menu__trigger')
  if (await clickControl(readTrigger, ctx, 220)) {
    const detailBtn = await waitForButtonByText(/Ver detalle/i, 1500, ctx.isActive, '[role="menu"]')
    if (await clickControl(detailBtn, ctx, pauseMs * 2)) {
      await closeAnyOpenDrawer(ctx)
    }
  }
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD CRM · 3/4 Editando cliente')
  const editTrigger = findRowTriggerByText(customerName, 'button.customer-actions-menu__trigger')
  if (await clickControl(editTrigger, ctx, 220)) {
    const editBtn = await waitForButtonByText(/^Editar$/i, 1500, ctx.isActive, '[role="menu"]')
    if (await clickControl(editBtn, ctx, pauseMs)) {
      const editNameInput = await waitForElement<HTMLInputElement>('input[name="fullName"]', 2500, ctx.isActive)
      if (editNameInput) {
        await typeField(editNameInput, editedName, ctx, charMs)
        const saveEditBtn = await waitForButtonByText(/^Guardar$/i, 2000, ctx.isActive)
        await clickControl(saveEditBtn, ctx, pauseMs)
        await waitForCondition(() => !document.querySelector('input[name="fullName"]'), 4000, ctx.isActive)
      }
    }
  }
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD CRM · 4/4 Desactivando cliente')
  const deleteTrigger = findRowTriggerByText(editedName, 'button.customer-actions-menu__trigger')
  if (await clickControl(deleteTrigger, ctx, 220)) {
    const deactivateBtn = await waitForButtonByText(/^Desactivar$/i, 1500, ctx.isActive, '[role="menu"]')
    if (await clickControl(deactivateBtn, ctx, pauseMs)) {
      const confirmBtn = await waitForButtonByText(
        /^Desactivar$/i,
        2000,
        ctx.isActive,
        '[role="alertdialog"], [role="dialog"]',
      )
      await clickControl(confirmBtn, ctx, pauseMs)
    }
  }
  ctx.onStatus('CRUD CRM · Ciclo completo')
}

async function runInventoryCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)
  const tag = makeTourTag()
  const productName = `Taladro Tour ${tag}`
  const sku = `TOUR-${tag}`

  ctx.onStatus('CRUD Inventario · 1/2 Creando producto y stock')
  const createBtn = await waitForButtonByText(/\+ Nuevo producto/i, 3500, ctx.isActive)
  if (!(await clickControl(createBtn, ctx, pauseMs))) return

  const nameInput = await waitForElement<HTMLInputElement>('#product-name', 2500, ctx.isActive)
  if (!nameInput) return
  await typeField(nameInput, productName, ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('#product-sku'), sku, ctx, charMs)
  const categorySelect = document.querySelector<HTMLSelectElement>('#product-category')
  if (categorySelect && categorySelect.options.length > 0) {
    await selectValue(categorySelect, categorySelect.options[0].value, ctx)
  }
  await typeField(document.querySelector<HTMLInputElement>('#product-unit'), 'unidad', ctx, charMs)
  await typeField(
    document.querySelector<HTMLTextAreaElement>('#product-description'),
    'Producto creado en vivo por el tour para demostrar catálogo y stock inicial ACID.',
    ctx,
    0,
  )
  await typeField(document.querySelector<HTMLInputElement>('#product-purchase-price'), '12.50', ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('#product-selling-price'), '24.90', ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('#product-initial-stock'), '25', ctx, charMs)
  await typeField(document.querySelector<HTMLInputElement>('#product-min-stock'), '5', ctx, charMs)

  const saveBtn = await waitForButtonByText(/Guardar producto/i, 2000, ctx.isActive)
  if (!(await clickControl(saveBtn, ctx, pauseMs))) return
  await waitForCondition(() => !document.querySelector('#product-name'), 4500, ctx.isActive)
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD Inventario · 2/2 Consultando disponibilidad')
  const trigger = findRowTriggerByText(productName, 'button.product-actions-menu__trigger')
  if (await clickControl(trigger, ctx, 220)) {
    const viewBtn = await waitForButtonByText(/Ver disponibilidad/i, 1500, ctx.isActive, '[role="menu"]')
    if (await clickControl(viewBtn, ctx, pauseMs * 2)) {
      await closeAnyOpenDrawer(ctx)
    }
  }
  ctx.onStatus('CRUD Inventario · Producto y stock verificados')
}

async function runPosCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)

  ctx.onStatus('CRUD POS · 1/2 Registrando venta con IVA 15%')
  const newSaleBtn = await waitForButtonByText(/\+ Nueva venta/i, 3500, ctx.isActive)
  if (await clickControl(newSaleBtn, ctx, pauseMs)) {
    const productSelect = await waitForElement<HTMLSelectElement>(
      'select[aria-label="Producto de inventario"]',
      3000,
      ctx.isActive,
    )
    if (productSelect && productSelect.options.length > 1) {
      await selectValue(productSelect, productSelect.options[1].value, ctx)
      const addLineBtn = await waitForButtonByText(/Agregar producto/i, 1500, ctx.isActive)
      if (await clickControl(addLineBtn, ctx, pauseMs)) {
        const qtyInput = await waitForElement<HTMLInputElement>(
          'input[id^="contract-quantity-"]',
          1500,
          ctx.isActive,
        )
        if (qtyInput) {
          await typeField(qtyInput, '1', ctx, charMs)
        }
        const confirmBtn = await waitForButtonByText(/Confirmar venta/i, 2000, ctx.isActive)
        await clickControl(confirmBtn, ctx, pauseMs * 2)
        await waitForCondition(() => window.location.pathname === '/pos', 5000, ctx.isActive)
      }
    } else {
      const backBtn = await waitForButtonByText(/Volver a Ventas/i, 1500, ctx.isActive)
      await clickControl(backBtn, ctx, pauseMs)
    }
  }
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD POS · 2/2 Consultando detalle de venta')
  const detailBtn = await waitForButtonByText(/Ver detalle/i, 3000, ctx.isActive)
  if (await clickControl(detailBtn, ctx, pauseMs * 2)) {
    await closeAnyOpenDrawer(ctx)
  }
  ctx.onStatus('CRUD POS · Venta emitida y verificada')
}

async function runAccountingCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { pauseMs } = getTiming(ctx.stepDurationMs)

  ctx.onStatus('Contabilidad · 1/2 Verificando asiento y partida doble')
  const detailBtn = await waitForButtonByText(/Ver detalle/i, 3000, ctx.isActive)
  if (await clickControl(detailBtn, ctx, pauseMs)) {
    const balanceEl = await waitForElement<HTMLElement>('.accounting-entry-drawer__balance', 1800, ctx.isActive)
    if (balanceEl) {
      await ctx.focusElement(balanceEl)
      await sleep(pauseMs * 2)
    }
    await closeAnyOpenDrawer(ctx)
  }
  if (!ctx.isActive()) return

  ctx.onStatus('Contabilidad · 2/2 Revisando resumen financiero')
  const summaryTab = await waitForButtonByText(/^Resumen$/i, 2000, ctx.isActive)
  if (await clickControl(summaryTab, ctx, pauseMs)) {
    const metricsEl = await waitForElement<HTMLElement>('.accounting-page__metrics', 1800, ctx.isActive)
    if (metricsEl) {
      await ctx.focusElement(metricsEl)
    }
  }
  ctx.onStatus('Contabilidad · Partida doble verificada')
}

async function runProjectsCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)
  const tag = makeTourTag()
  const projectName = `Proyecto Tour ${tag}`
  const taskTitle = `Tarea Demo ${tag}`

  ctx.onStatus('CRUD Proyectos · 1/4 Creando proyecto')
  const createBtn = await waitForButtonByText(/\+ Nuevo proyecto|Crear proyecto/i, 3500, ctx.isActive)
  if (!(await clickControl(createBtn, ctx, pauseMs))) return

  const nameInput = await waitForElement<HTMLInputElement>('#project-name', 2500, ctx.isActive)
  if (!nameInput) return
  await typeField(nameInput, projectName, ctx, charMs)
  await typeField(
    document.querySelector<HTMLTextAreaElement>('#project-description'),
    'Proyecto creado en vivo para demostrar tablero Kanban y tareas.',
    ctx,
    0,
  )
  await typeField(document.querySelector<HTMLInputElement>('#project-start-date'), '2026-12-20', ctx, 0)
  await typeField(document.querySelector<HTMLInputElement>('#project-end-date'), '2026-12-30', ctx, 0)

  const saveProjectBtn = await waitForButtonByText(/Guardar proyecto/i, 2000, ctx.isActive)
  if (!(await clickControl(saveProjectBtn, ctx, pauseMs))) return
  await waitForCondition(() => !document.querySelector('#project-name'), 4000, ctx.isActive)
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD Proyectos · 2/4 Abriendo tablero Kanban')
  const boardBtn =
    findRowTriggerByText(projectName, 'button[aria-label^="Ver tablero de"]') ??
    (await waitForButtonByText(/Ver tablero/i, 2500, ctx.isActive))
  if (!(await clickControl(boardBtn, ctx, pauseMs))) return

  ctx.onStatus('CRUD Proyectos · 3/4 Creando tarea')
  const newTaskBtn = await waitForButtonByText(/\+ Nueva tarea/i, 2500, ctx.isActive)
  if (await clickControl(newTaskBtn, ctx, pauseMs)) {
    const taskTitleInput = await waitForElement<HTMLInputElement>('#task-title', 2500, ctx.isActive)
    if (taskTitleInput) {
      await typeField(taskTitleInput, taskTitle, ctx, charMs)
      await typeField(
        document.querySelector<HTMLTextAreaElement>('#task-description'),
        'Tarea registrada automáticamente en vivo.',
        ctx,
        0,
      )
      const saveTaskBtn = await waitForButtonByText(/Guardar tarea/i, 2000, ctx.isActive)
      await clickControl(saveTaskBtn, ctx, pauseMs)
      await waitForCondition(() => !document.querySelector('#task-title'), 4000, ctx.isActive)
    }
  }
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD Proyectos · 4/4 Actualizando estado en Kanban')
  const statusSelect = await waitForElement<HTMLSelectElement>('select.kanban-card__status-select', 2500, ctx.isActive)
  if (statusSelect) {
    const nextValue = statusSelect.value === 'IN_PROGRESS' ? 'COMPLETED' : 'IN_PROGRESS'
    await selectValue(statusSelect, nextValue, ctx)
    await sleep(pauseMs * 2)
  }
  await closeAnyOpenDrawer(ctx)
  ctx.onStatus('CRUD Proyectos · Proyecto y tarea actualizados')
}

async function runMarketingCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)
  const tag = makeTourTag()
  const campaignName = `Campaña Tour ${tag}`

  ctx.onStatus('CRUD Marketing · 1/4 Creando campaña')
  const createBtn = await waitForButtonByText(/\+ Nueva campaña|Crear campaña/i, 3500, ctx.isActive)
  if (!(await clickControl(createBtn, ctx, pauseMs))) return

  const nameInput = await waitForElement<HTMLInputElement>('#campaign-name', 2500, ctx.isActive)
  if (!nameInput) return
  await typeField(nameInput, campaignName, ctx, charMs)
  await typeField(
    document.querySelector<HTMLTextAreaElement>('#campaign-description'),
    'Campaña creada en vivo por el tour para demostrar ciclo completo.',
    ctx,
    0,
  )
  await typeField(document.querySelector<HTMLInputElement>('#campaign-start-date'), '2026-12-20', ctx, 0)
  await typeField(document.querySelector<HTMLInputElement>('#campaign-end-date'), '2026-12-31', ctx, 0)

  const saveBtn = await waitForButtonByText(/Guardar campaña/i, 2000, ctx.isActive)
  if (!(await clickControl(saveBtn, ctx, pauseMs))) return
  await waitForCondition(() => !document.querySelector('#campaign-name'), 4000, ctx.isActive)
  await sleep(pauseMs)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD Marketing · 2/4 Abriendo detalle de campaña')
  const detailBtn =
    findRowTriggerByText(campaignName, 'button[aria-label^="Ver campaña"]') ??
    (await waitForButtonByText(/Ver detalle/i, 2500, ctx.isActive))
  if (!(await clickControl(detailBtn, ctx, pauseMs))) return

  ctx.onStatus('CRUD Marketing · 3/4 Avanzando estado')
  const moveBtn = await waitForButtonByText(/^Mover a /i, 2000, ctx.isActive, '.campaign-drawer__status-actions')
  await clickControl(moveBtn, ctx, pauseMs * 2)
  if (!ctx.isActive()) return

  ctx.onStatus('CRUD Marketing · 4/4 Cancelando campaña')
  const cancelBtn = await waitForButtonByText(/Cancelar campaña/i, 2000, ctx.isActive, '.campaign-drawer__status-actions')
  await clickControl(cancelBtn, ctx, pauseMs * 2)
  await closeAnyOpenDrawer(ctx)
  ctx.onStatus('CRUD Marketing · Ciclo completo')
}

async function runSettingsCrud(ctx: TourCrudRunnerContext): Promise<void> {
  const { charMs, pauseMs } = getTiming(ctx.stepDurationMs)

  ctx.onStatus('CRUD Configuración · 1/2 Editando datos fiscales')
  const phoneInput = await waitForElement<HTMLInputElement>('.org-tab input[type="tel"]', 3000, ctx.isActive)
  if (!phoneInput) return
  const current = phoneInput.value.trim() || '022750100'
  const lastDigit = current.slice(-1)
  const toggledDigit = lastDigit === '9' ? '8' : '9'
  const nextPhone = current.length >= 7 ? `${current.slice(0, -1)}${toggledDigit}` : '022750109'
  await typeField(phoneInput, nextPhone, ctx, charMs)

  ctx.onStatus('CRUD Configuración · 2/2 Guardando cambios')
  const saveBtn = await waitForButtonByText(/Guardar cambios/i, 2000, ctx.isActive, '.org-tab__actions')
  await clickControl(saveBtn, ctx, pauseMs * 2)
  ctx.onStatus('CRUD Configuración · Cambios guardados')
}

// SOLID: OCP — DESPACHA EL FLUJO CRUD DE CADA MÓDULO SEGÚN LA ACCIÓN DECLARADA EN EL PASO.
export function isTourCrudAction(action?: TourActionType): boolean {
  return Boolean(action && action.startsWith('crud-'))
}

export async function runTourCrudAction(
  action: TourActionType,
  ctx: TourCrudRunnerContext,
): Promise<void> {
  try {
    switch (action) {
      case 'crud-crm':
        await runCrmCrud(ctx)
        break
      case 'crud-inventory':
        await runInventoryCrud(ctx)
        break
      case 'crud-pos':
        await runPosCrud(ctx)
        break
      case 'crud-accounting':
        await runAccountingCrud(ctx)
        break
      case 'crud-projects':
        await runProjectsCrud(ctx)
        break
      case 'crud-marketing':
        await runMarketingCrud(ctx)
        break
      case 'crud-settings':
        await runSettingsCrud(ctx)
        break
      default:
        break
    }
  } finally {
    if (ctx.isActive()) {
      ctx.syncBoxes()
    }
  }
}
