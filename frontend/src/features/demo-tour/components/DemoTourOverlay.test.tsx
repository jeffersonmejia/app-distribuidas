import { describe, it, expect, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DemoTourOverlay } from './DemoTourOverlay'
import { renderWithProviders } from '../../../test/renderWithProviders'

describe('DemoTourOverlay', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('permite activar el toggle del tour, iniciar la presentación de 10m y cambiar duración', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DemoTourOverlay />, { initialPath: '/login' })

    const toggle = screen.getByRole('button', { name: /Tour:/i })
    if (toggle.textContent?.includes('OFF')) {
      await user.click(toggle)
    }

    const startBtn = screen.getByRole('button', { name: /Iniciar tour \(10m\)/i })
    await user.click(startBtn)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/00:00 \/ 10:00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '5m' }))
    expect(screen.getByText(/00:00 \/ 05:00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
