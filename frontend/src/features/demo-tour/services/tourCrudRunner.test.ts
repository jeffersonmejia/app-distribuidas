// SOLID: SRP — PRUEBAS UNITARIAS DEL EJECUTOR CRUD EN VIVO PARA CADA MÓDULO DEL TOUR.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { isTourCrudAction, runTourCrudAction, type TourCrudRunnerContext } from './tourCrudRunner'

function makeVisible(el: HTMLElement): void {
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      top: 10,
      left: 10,
      width: 120,
      height: 36,
      right: 130,
      bottom: 46,
      x: 10,
      y: 10,
      toJSON: () => ({}),
    }),
  })
}

function createContext(overrides: Partial<TourCrudRunnerContext> = {}) {
  const statuses: Array<string | null> = []
  const focused: HTMLElement[] = []
  const syncBoxes = vi.fn()
  const ctx: TourCrudRunnerContext = {
    isActive: () => true,
    focusElement: async (el) => {
      if (el) focused.push(el)
    },
    onStatus: (status) => {
      statuses.push(status)
    },
    syncBoxes,
    stepDurationMs: 1000,
    ...overrides,
  }
  return { ctx, statuses, focused, syncBoxes }
}

describe('tourCrudRunner', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('identifica correctamente las acciones CRUD', () => {
    expect(isTourCrudAction('crud-crm')).toBe(true)
    expect(isTourCrudAction('crud-inventory')).toBe(true)
    expect(isTourCrudAction('crud-pos')).toBe(true)
    expect(isTourCrudAction('crud-accounting')).toBe(true)
    expect(isTourCrudAction('crud-projects')).toBe(true)
    expect(isTourCrudAction('crud-marketing')).toBe(true)
    expect(isTourCrudAction('crud-settings')).toBe(true)
    expect(isTourCrudAction('login-admin')).toBe(false)
    expect(isTourCrudAction('none')).toBe(false)
    expect(isTourCrudAction(undefined)).toBe(false)
  })

  it('ejecuta el flujo CRUD completo en CRM (crear, leer, editar, desactivar)', async () => {
    let createdName = ''
    let editedName = ''
    let deactivated = false

    const newBtn = document.createElement('button')
    newBtn.textContent = '+ Nuevo cliente'
    makeVisible(newBtn)
    newBtn.addEventListener('click', () => {
      const drawer = document.createElement('div')
      drawer.className = 'drawer'
      drawer.innerHTML = `
        <input name="fullName" />
        <input name="cedula" />
        <input name="email" />
        <input name="phone" />
        <button type="submit">Guardar</button>
      `
      drawer.querySelectorAll<HTMLElement>('input, button').forEach(makeVisible)
      drawer.querySelector('button')!.addEventListener('click', () => {
        createdName = drawer.querySelector<HTMLInputElement>('input[name="fullName"]')!.value
        drawer.remove()
        const table = document.createElement('table')
        const tbody = document.createElement('tbody')
        const tr = document.createElement('tr')
        const nameCell = document.createElement('td')
        nameCell.textContent = createdName
        const actionCell = document.createElement('td')
        const trigger = document.createElement('button')
        trigger.className = 'customer-actions-menu__trigger'
        trigger.textContent = '⋮'
        actionCell.appendChild(trigger)
        tr.append(nameCell, actionCell)
        tbody.appendChild(tr)
        table.appendChild(tbody)
        makeVisible(trigger)
        trigger.addEventListener('click', () => {
          document.querySelector('[role="menu"]')?.remove()
          const menu = document.createElement('div')
          menu.setAttribute('role', 'menu')
          menu.innerHTML = `
            <button>Ver detalle</button>
            <button>Editar</button>
            <button>Desactivar</button>
          `
          const [detailBtn, editBtn, deactBtn] = Array.from(menu.querySelectorAll('button'))
          ;[detailBtn, editBtn, deactBtn].forEach(makeVisible)
          detailBtn.addEventListener('click', () => {
            menu.remove()
            const detail = document.createElement('div')
            detail.className = 'drawer'
            detail.innerHTML = '<button class="drawer__close-btn" aria-label="Cerrar panel">X</button>'
            const closeBtn = detail.querySelector<HTMLButtonElement>('button')!
            makeVisible(closeBtn)
            closeBtn.addEventListener('click', () => detail.remove())
            document.body.appendChild(detail)
          })
          editBtn.addEventListener('click', () => {
            menu.remove()
            const editDrawer = document.createElement('div')
            editDrawer.className = 'drawer'
            const fullNameInput = document.createElement('input')
            fullNameInput.name = 'fullName'
            fullNameInput.value = createdName
            const saveEditBtn = document.createElement('button')
            saveEditBtn.type = 'submit'
            saveEditBtn.textContent = 'Guardar'
            editDrawer.append(fullNameInput, saveEditBtn)
            editDrawer.querySelectorAll<HTMLElement>('input, button').forEach(makeVisible)
            editDrawer.querySelector('button')!.addEventListener('click', () => {
              editedName = editDrawer.querySelector<HTMLInputElement>('input[name="fullName"]')!.value
              table.querySelector('td')!.textContent = editedName
              editDrawer.remove()
            })
            document.body.appendChild(editDrawer)
          })
          deactBtn.addEventListener('click', () => {
            menu.remove()
            const dialog = document.createElement('div')
            dialog.setAttribute('role', 'dialog')
            dialog.innerHTML = '<button>Desactivar</button>'
            const confirm = dialog.querySelector<HTMLButtonElement>('button')!
            makeVisible(confirm)
            confirm.addEventListener('click', () => {
              deactivated = true
              dialog.remove()
            })
            document.body.appendChild(dialog)
          })
          document.body.appendChild(menu)
        })
        document.body.appendChild(table)
      })
      document.body.appendChild(drawer)
    })
    document.body.appendChild(newBtn)

    const { ctx, statuses, syncBoxes } = createContext()
    await runTourCrudAction('crud-crm', ctx)

    expect(createdName).toMatch(/^Cliente Tour \d{4}$/)
    expect(editedName).toMatch(/^Cliente Tour \d{4} Editado$/)
    expect(deactivated).toBe(true)
    expect(statuses).toContain('CRUD CRM · Ciclo completo')
    expect(syncBoxes).toHaveBeenCalled()
  })

  it('ejecuta el flujo CRUD en Inventario (crear producto y consultar disponibilidad)', async () => {
    let savedSku = ''
    let availabilityOpened = false

    const newBtn = document.createElement('button')
    newBtn.textContent = '+ Nuevo producto'
    makeVisible(newBtn)
    newBtn.addEventListener('click', () => {
      const drawer = document.createElement('div')
      drawer.className = 'drawer'
      drawer.innerHTML = `
        <input id="product-name" />
        <input id="product-sku" />
        <select id="product-category"><option value="Herramientas">Herramientas</option></select>
        <input id="product-unit" />
        <textarea id="product-description"></textarea>
        <input id="product-purchase-price" />
        <input id="product-selling-price" />
        <input id="product-initial-stock" />
        <input id="product-min-stock" />
        <button type="submit">Guardar producto</button>
      `
      drawer.querySelectorAll<HTMLElement>('input, select, textarea, button').forEach(makeVisible)
      drawer.querySelector('button')!.addEventListener('click', () => {
        const name = drawer.querySelector<HTMLInputElement>('#product-name')!.value
        savedSku = drawer.querySelector<HTMLInputElement>('#product-sku')!.value
        drawer.remove()
        const table = document.createElement('table')
        const tbody = document.createElement('tbody')
        const tr = document.createElement('tr')
        const nameCell = document.createElement('td')
        nameCell.textContent = name
        const actionCell = document.createElement('td')
        const trigger = document.createElement('button')
        trigger.className = 'product-actions-menu__trigger'
        trigger.textContent = '⋮'
        actionCell.appendChild(trigger)
        tr.append(nameCell, actionCell)
        tbody.appendChild(tr)
        table.appendChild(tbody)
        makeVisible(trigger)
        trigger.addEventListener('click', () => {
          const menu = document.createElement('div')
          menu.setAttribute('role', 'menu')
          menu.innerHTML = '<button>Ver disponibilidad</button>'
          const viewBtn = menu.querySelector<HTMLButtonElement>('button')!
          makeVisible(viewBtn)
          viewBtn.addEventListener('click', () => {
            availabilityOpened = true
            menu.remove()
          })
          document.body.appendChild(menu)
        })
        document.body.appendChild(table)
      })
      document.body.appendChild(drawer)
    })
    document.body.appendChild(newBtn)

    const { ctx, statuses } = createContext()
    await runTourCrudAction('crud-inventory', ctx)

    expect(savedSku).toMatch(/^TOUR-\d{4}$/)
    expect(availabilityOpened).toBe(true)
    expect(statuses).toContain('CRUD Inventario · Producto y stock verificados')
  })

  it('ejecuta el flujo CRUD en POS, Contabilidad, Proyectos, Marketing y Configuración', async () => {
    // 1. POS
    let saleConfirmed = false
    let saleDetailOpened = false
    const newSaleBtn = document.createElement('button')
    newSaleBtn.textContent = '+ Nueva venta'
    makeVisible(newSaleBtn)
    newSaleBtn.addEventListener('click', () => {
      document.body.innerHTML = `
        <select aria-label="Producto de inventario">
          <option value="">Seleccionar</option>
          <option value="prod-1">Taladro · 10 unidad</option>
        </select>
        <button>Agregar producto</button>
        <button>Confirmar venta</button>
      `
      document.querySelectorAll<HTMLElement>('select, button').forEach(makeVisible)
      const [addBtn, confirmBtn] = Array.from(document.querySelectorAll('button'))
      addBtn.addEventListener('click', () => {
        const qty = document.createElement('input')
        qty.id = 'contract-quantity-prod-1'
        makeVisible(qty)
        document.body.appendChild(qty)
      })
      confirmBtn.addEventListener('click', () => {
        saleConfirmed = true
        window.history.pushState({}, '', '/pos')
        document.body.innerHTML = '<button aria-label="Ver detalle de la venta 1">Ver detalle</button>'
        const detailBtn = document.querySelector<HTMLButtonElement>('button')!
        makeVisible(detailBtn)
        detailBtn.addEventListener('click', () => {
          saleDetailOpened = true
        })
      })
    })
    document.body.appendChild(newSaleBtn)
    await runTourCrudAction('crud-pos', createContext().ctx)
    expect(saleConfirmed).toBe(true)
    expect(saleDetailOpened).toBe(true)

    // 2. Contabilidad
    let summaryClicked = false
    document.body.innerHTML = `
      <button aria-label="Ver detalle de AS-001">Ver detalle</button>
      <button role="tab">Resumen</button>
    `
    const [accDetailBtn, summaryBtn] = Array.from(document.querySelectorAll('button'))
    ;[accDetailBtn, summaryBtn].forEach(makeVisible)
    accDetailBtn.addEventListener('click', () => {
      const balance = document.createElement('p')
      balance.className = 'accounting-entry-drawer__balance'
      balance.textContent = 'Verificación de cuadre: asiento balanceado.'
      makeVisible(balance)
      document.body.appendChild(balance)
    })
    summaryBtn.addEventListener('click', () => {
      summaryClicked = true
      const metrics = document.createElement('section')
      metrics.className = 'accounting-page__metrics'
      makeVisible(metrics)
      document.body.appendChild(metrics)
    })
    await runTourCrudAction('crud-accounting', createContext().ctx)
    expect(summaryClicked).toBe(true)

    // 3. Proyectos (crear proyecto, abrir tablero, crear tarea, cambiar estado)
    let taskStatusUpdated = ''
    document.body.innerHTML = '<button>+ Nuevo proyecto</button>'
    const newProjBtn = document.querySelector<HTMLButtonElement>('button')!
    makeVisible(newProjBtn)
    newProjBtn.addEventListener('click', () => {
      const drawer = document.createElement('div')
      drawer.innerHTML = `
        <input id="project-name" />
        <textarea id="project-description"></textarea>
        <input id="project-start-date" />
        <input id="project-end-date" />
        <button type="submit">Guardar proyecto</button>
      `
      drawer.querySelectorAll<HTMLElement>('input, textarea, button').forEach(makeVisible)
      drawer.querySelector('button')!.addEventListener('click', () => {
        const name = drawer.querySelector<HTMLInputElement>('#project-name')!.value
        drawer.remove()
        document.body.replaceChildren()
        const table = document.createElement('table')
        const tbody = document.createElement('tbody')
        const tr = document.createElement('tr')
        const nameCell = document.createElement('td')
        nameCell.textContent = name
        const actionCell = document.createElement('td')
        const boardBtn = document.createElement('button')
        boardBtn.setAttribute('aria-label', `Ver tablero de ${name}`)
        boardBtn.textContent = 'Ver tablero'
        actionCell.appendChild(boardBtn)
        tr.append(nameCell, actionCell)
        tbody.appendChild(tr)
        table.appendChild(tbody)
        document.body.appendChild(table)
        makeVisible(boardBtn)
        boardBtn.addEventListener('click', () => {
          const board = document.createElement('div')
          board.className = 'drawer'
          board.innerHTML = '<button>+ Nueva tarea</button><button class="drawer__close-btn" aria-label="Cerrar panel">X</button>'
          const [newTaskBtn, closeBtn] = Array.from(board.querySelectorAll('button'))
          ;[newTaskBtn, closeBtn].forEach(makeVisible)
          newTaskBtn.addEventListener('click', () => {
            const taskForm = document.createElement('div')
            taskForm.innerHTML = '<input id="task-title" /><textarea id="task-description"></textarea><button>Guardar tarea</button>'
            taskForm.querySelectorAll<HTMLElement>('input, textarea, button').forEach(makeVisible)
            taskForm.querySelector('button')!.addEventListener('click', () => {
              taskForm.remove()
              const select = document.createElement('select')
              select.className = 'kanban-card__status-select'
              select.innerHTML = '<option value="PENDING">Pendiente</option><option value="IN_PROGRESS">En progreso</option>'
              makeVisible(select)
              select.addEventListener('change', () => {
                taskStatusUpdated = select.value
              })
              board.appendChild(select)
            })
            document.body.appendChild(taskForm)
          })
          closeBtn.addEventListener('click', () => board.remove())
          document.body.appendChild(board)
        })
      })
      document.body.appendChild(drawer)
    })
    await runTourCrudAction('crud-projects', createContext().ctx)
    expect(taskStatusUpdated).toBe('IN_PROGRESS')

    // 4. Marketing (crear campaña, ver detalle, avanzar estado, cancelar)
    let moved = false
    let cancelled = false
    document.body.innerHTML = '<button>+ Nueva campaña</button>'
    const newCampBtn = document.querySelector<HTMLButtonElement>('button')!
    makeVisible(newCampBtn)
    newCampBtn.addEventListener('click', () => {
      const drawer = document.createElement('div')
      drawer.innerHTML = `
        <input id="campaign-name" />
        <textarea id="campaign-description"></textarea>
        <input id="campaign-start-date" />
        <input id="campaign-end-date" />
        <button>Guardar campaña</button>
      `
      drawer.querySelectorAll<HTMLElement>('input, textarea, button').forEach(makeVisible)
      drawer.querySelector('button')!.addEventListener('click', () => {
        const name = drawer.querySelector<HTMLInputElement>('#campaign-name')!.value
        drawer.remove()
        document.body.replaceChildren()
        const table = document.createElement('table')
        const tbody = document.createElement('tbody')
        const tr = document.createElement('tr')
        const nameCell = document.createElement('td')
        nameCell.textContent = name
        const actionCell = document.createElement('td')
        const detailBtn = document.createElement('button')
        detailBtn.setAttribute('aria-label', `Ver campaña ${name}`)
        detailBtn.textContent = 'Ver detalle'
        actionCell.appendChild(detailBtn)
        tr.append(nameCell, actionCell)
        tbody.appendChild(tr)
        table.appendChild(tbody)
        document.body.appendChild(table)
        makeVisible(detailBtn)
        detailBtn.addEventListener('click', () => {
          const detail = document.createElement('div')
          detail.className = 'drawer'
          detail.innerHTML = `
            <div class="campaign-drawer__status-actions">
              <button>Mover a Activa</button>
              <button>Cancelar campaña</button>
            </div>
            <button class="drawer__close-btn" aria-label="Cerrar panel">X</button>
          `
          const [moveBtn, cancelBtn, closeBtn] = Array.from(detail.querySelectorAll('button'))
          ;[moveBtn, cancelBtn, closeBtn].forEach(makeVisible)
          moveBtn.addEventListener('click', () => {
            moved = true
          })
          cancelBtn.addEventListener('click', () => {
            cancelled = true
          })
          closeBtn.addEventListener('click', () => detail.remove())
          document.body.appendChild(detail)
        })
      })
      document.body.appendChild(drawer)
    })
    await runTourCrudAction('crud-marketing', createContext().ctx)
    expect(moved).toBe(true)
    expect(cancelled).toBe(true)

    // 5. Settings (editar teléfono y guardar)
    let savedPhone = ''
    document.body.innerHTML = `
      <div class="org-tab">
        <input type="tel" value="022750100" />
        <div class="org-tab__actions">
          <button type="submit">Guardar cambios</button>
        </div>
      </div>
    `
    const tel = document.querySelector<HTMLInputElement>('input[type="tel"]')!
    const saveSettings = document.querySelector<HTMLButtonElement>('button[type="submit"]')!
    ;[tel, saveSettings].forEach(makeVisible)
    saveSettings.addEventListener('click', () => {
      savedPhone = tel.value
    })
    await runTourCrudAction('crud-settings', createContext().ctx)
    expect(savedPhone).toBe('022750109')
  })

  it('detiene la ejecución limpiamente si el tour se cancela', async () => {
    const { ctx, statuses } = createContext({ isActive: () => false })
    await runTourCrudAction('crud-crm', ctx)
    expect(statuses).toEqual(['CRUD CRM · 1/4 Creando cliente'])
  })
})
