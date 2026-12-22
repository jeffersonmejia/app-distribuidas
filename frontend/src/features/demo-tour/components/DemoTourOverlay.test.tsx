import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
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
    expect(screen.getByText('Etapa 1/17')).toBeInTheDocument()
    expect(screen.getAllByText(/Keycloak/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/00:00 \/ 10:00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Etapa 2/17')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Duración del tour'), '5')
    expect(screen.getByText('Etapa 1/17')).toBeInTheDocument()
    expect(screen.getByText(/00:00 \/ 05:00/)).toBeInTheDocument()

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
    expect(screen.getByText('Etapa 1/17')).toBeInTheDocument()
  })
})
