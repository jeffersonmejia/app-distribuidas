import { describe, it, expect, beforeEach } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DemoTourOverlay } from './DemoTourOverlay'
import { renderWithProviders } from '../../../test/renderWithProviders'

describe('DemoTourOverlay', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('muestra 1 solo párrafo, etapa abajo y controles integrados con duración ajustable', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DemoTourOverlay />, { initialPath: '/login' })

    const toggle = screen.getByRole('button', { name: /^Tour (ON|OFF)$/i })
    if (toggle.textContent?.includes('OFF')) {
      await user.click(toggle)
    }

    expect(screen.getByRole('switch', { name: 'Ejecutivo' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'Técnico' })).toHaveAttribute('aria-checked', 'true')

    await user.selectOptions(screen.getByLabelText('Duración inicial del tour'), '10')
    await user.click(screen.getByRole('button', { name: /Iniciar tour/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Etapa 1/18')).toBeInTheDocument()
    expect(screen.getAllByText(/Keycloak/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByLabelText(/Tiempo restante de etapa/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Etapa 2/18')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Duración del tour'), '5')
    expect(screen.getByText('Etapa 2/18')).toBeInTheDocument()
    expect(screen.getByLabelText(/Tiempo restante de etapa/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('permite seccionar el tour por rol y conserva el recorrido completo al elegir Todos', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DemoTourOverlay />, { initialPath: '/login' })

    const toggle = screen.getByRole('button', { name: /^Tour (ON|OFF)$/i })
    if (toggle.textContent?.includes('OFF')) {
      await user.click(toggle)
    }

    const roleSelect = screen.getByLabelText('Rol del tour')
    expect(roleSelect).toHaveValue('todos')

    await user.selectOptions(roleSelect, 'ventas')
    await user.click(screen.getByRole('button', { name: /Iniciar tour/i }))
    expect(screen.getByText('Etapa 1/5')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Rol activo del tour'), 'contabilidad')
    expect(screen.getByText('Etapa 1/4')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Rol activo del tour'), 'todos')
    expect(screen.getByText('Etapa 1/18')).toBeInTheDocument()
  })

  it('permite arrastrar el modal del tour desde su cabecera para reubicarlo', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DemoTourOverlay />, { initialPath: '/login' })

    const toggle = screen.getByRole('button', { name: /^Tour (ON|OFF)$/i })
    if (toggle.textContent?.includes('OFF')) {
      await user.click(toggle)
    }

    await user.click(screen.getByRole('button', { name: /Iniciar tour/i }))
    const dialog = screen.getByRole('dialog')
    const header = dialog.querySelector('.demo-tour-popover__head') as HTMLElement
    const initialTop = dialog.style.top

    fireEvent.pointerDown(header, { button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(window, { clientX: 220, clientY: 180 })
    fireEvent.pointerUp(window)

    expect(dialog.style.top).not.toBe(initialTop)

    // Intenta arrastrar fuera de los límites del viewport: debe quedar acotado dentro de [16px, viewport - margen]
    fireEvent.pointerDown(header, { button: 0, clientX: 220, clientY: 180 })
    fireEvent.pointerMove(window, { clientX: 9999, clientY: 9999 })
    fireEvent.pointerUp(window)

    expect(Number.parseInt(dialog.style.left, 10)).toBeLessThanOrEqual(window.innerWidth - 16)
    expect(Number.parseInt(dialog.style.top, 10)).toBeLessThanOrEqual(window.innerHeight - 16)
    expect(Number.parseInt(dialog.style.left, 10)).toBeGreaterThanOrEqual(16)
    expect(Number.parseInt(dialog.style.top, 10)).toBeGreaterThanOrEqual(16)
  })

  it('mantiene el tour desactivado y oculto en versión móvil', () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 })
    try {
      renderWithProviders(<DemoTourOverlay />, { initialPath: '/login' })
      expect(screen.queryByRole('region', { name: /control de modo tour/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^Tour (ON|OFF)$/i })).not.toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalWidth })
    }
  })
})
