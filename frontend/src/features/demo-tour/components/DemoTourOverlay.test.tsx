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

    expect(screen.getByRole('button', { name: 'Ejecutivo' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: /Iniciar tour 10m/i }))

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
})
