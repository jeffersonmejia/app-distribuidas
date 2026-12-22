import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UserMenu } from './UserMenu'
import { renderWithProviders, cleanupSessionTestState } from '../../../../test/renderWithProviders'

describe('UserMenu', () => {
  beforeEach(() => {
    cleanupSessionTestState()
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('renderiza el botón de perfil con icono de persona sin iniciales', async () => {
    renderWithProviders(<UserMenu />)

    await waitFor(() => {
      const btn = screen.getByRole('button', { name: /cuenta de usuario: carlos alberto mendoza/i })
      expect(btn).toBeInTheDocument()
      expect(btn.querySelector('svg')).toBeInTheDocument()
      expect(btn.querySelector('.app-sidebar__tooltip')).toHaveTextContent('Cuenta')
    })
  })

  it('despliega el menú al pulsar el botón mostrando datos de usuario y nombre de organización informativa', async () => {
    const user = userEvent.setup()
    renderWithProviders(<UserMenu />)

    const trigger = await screen.findByRole('button', {
      name: /cuenta de usuario: carlos alberto mendoza/i,
    })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu', { name: /opciones de usuario/i })).toBeInTheDocument()
    expect(screen.getByText('Carlos Alberto Mendoza')).toBeInTheDocument()
    expect(screen.getByText('carlos.mendoza@ficcion.test')).toBeInTheDocument()
    expect(screen.getByText('Administrador Comercial')).toBeInTheDocument()
    expect(screen.getByText('Andina Importaciones S.A.')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /cerrar sesión/i })).toBeInTheDocument()
  })

  it('cierra el menú al presionar Escape', async () => {
    const user = userEvent.setup()
    renderWithProviders(<UserMenu />)

    const trigger = await screen.findByRole('button', {
      name: /cuenta de usuario: carlos alberto mendoza/i,
    })
    await user.click(trigger)

    expect(screen.getByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
  })

  it('cierra la sesión al hacer clic en "Cerrar sesión"', async () => {
    const user = userEvent.setup()
    renderWithProviders(<UserMenu />)

    const trigger = await screen.findByRole('button', {
      name: /cuenta de usuario: carlos alberto mendoza/i,
    })
    await user.click(trigger)

    const logoutBtn = screen.getByRole('menuitem', { name: /cerrar sesión/i })
    await user.click(logoutBtn)

    await waitFor(() => {
      // Al cerrar sesión, user es null y UserMenu retorna null
      expect(
        screen.queryByRole('button', { name: /cuenta de usuario/i })
      ).not.toBeInTheDocument()
    })
  })
})
