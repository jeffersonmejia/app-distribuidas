import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sidebar, SIDEBAR_NAV_ITEMS, isSidebarItemActive } from './Sidebar'
import { renderWithProviders, cleanupSessionTestState } from '../../../test/renderWithProviders'

function renderSidebar(currentPath = '/') {
  return renderWithProviders(<Sidebar currentPath={currentPath} />, {
    initialPath: currentPath,
  })
}

describe('Sidebar Component', () => {
  beforeEach(() => {
    cleanupSessionTestState()
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('renderiza exactamente los 8 enlaces de navegación', () => {
    renderSidebar('/')
    const nav = screen.getByRole('navigation', { name: 'Módulos del sistema' })
    const links = nav.querySelectorAll('a')
    expect(links).toHaveLength(8)
  })

  it('asigna título y aria-label correctos en español a cada enlace', () => {
    renderSidebar('/')
    for (const item of SIDEBAR_NAV_ITEMS) {
      const link = screen.getByRole('link', { name: item.label })
      expect(link).toHaveAttribute('title', item.label)
      expect(link).toHaveAttribute('href', item.path)
    }
  })

  it('aplica aria-current="page" únicamente a la ruta exacta para "/"', () => {
    expect(isSidebarItemActive('/', '/')).toBe(true)
    expect(isSidebarItemActive('/', '/crm')).toBe(false)
    expect(isSidebarItemActive('/', '/inventory/items')).toBe(false)
  })

  it('aplica aria-current="page" en subrutas de módulos (ej. /crm/123)', () => {
    expect(isSidebarItemActive('/crm', '/crm')).toBe(true)
    expect(isSidebarItemActive('/crm', '/crm/123')).toBe(true)
    expect(isSidebarItemActive('/crm', '/crm/nuevo')).toBe(true)
    expect(isSidebarItemActive('/crm', '/inventory')).toBe(false)
  })

  it('refleja en el DOM el estado activo para subrutas sin activar la raíz "/"', () => {
    renderSidebar('/crm/123')
    const crmLink = screen.getByRole('link', { name: 'Clientes' })
    expect(crmLink).toHaveAttribute('aria-current', 'page')
    expect(crmLink).toHaveClass('app-sidebar__item--active')

    const homeLink = screen.getByRole('link', { name: 'Panel general' })
    expect(homeLink).not.toHaveAttribute('aria-current')
    expect(homeLink).not.toHaveClass('app-sidebar__item--active')
  })

  it('renderiza campana de notificaciones y menú de usuario por defecto', async () => {
    renderSidebar('/')
    expect(screen.getByRole('button', { name: /Notificaciones/i })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Cuenta de usuario/i })).toBeInTheDocument()
  })

  it('abre la campana, muestra 3 notificaciones y limpia el punto rojo en memoria', async () => {
    const user = userEvent.setup()
    renderSidebar('/')
    const bell = screen.getByRole('button', { name: /Notificaciones, hay nuevas/i })
    expect(bell.querySelector('.notification-bell__dot')).toBeInTheDocument()

    await user.click(bell)
    expect(screen.getByRole('menu', { name: 'Notificaciones' })).toBeInTheDocument()
    expect(screen.getAllByRole('menuitem')).toHaveLength(3)
    expect(screen.getByText('Stock bajo en 3 productos')).toBeInTheDocument()
    expect(bell.querySelector('.notification-bell__dot')).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Notificaciones' })).not.toBeInTheDocument()
    expect(bell).toHaveFocus()
  })

  it('permite renderizar footer personalizado mediante prop footer', () => {
    renderWithProviders(<Sidebar currentPath="/" footer={<div data-testid="custom-footer">Footer</div>} />, {
      initialPath: '/',
    })
    expect(screen.getByTestId('custom-footer')).toBeInTheDocument()
  })

  it('permite navegar y hacer foco en los enlaces usando Tab', async () => {
    const user = userEvent.setup()
    renderSidebar('/')

    await user.tab()
    expect(screen.getByRole('link', { name: 'Ir a Panel general' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('link', { name: 'Panel general' })).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('link', { name: 'Contabilidad' })).toHaveFocus()
  })
})
