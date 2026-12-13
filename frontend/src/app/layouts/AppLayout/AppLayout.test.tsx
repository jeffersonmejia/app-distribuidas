import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppLayout } from './AppLayout'
import { PlaceholderPage } from '../PlaceholderPage'
import { renderWithProviders, cleanupSessionTestState } from '../../../test/renderWithProviders'

describe('AppLayout and PlaceholderPage', () => {
  beforeEach(() => {
    cleanupSessionTestState()
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('renderiza el skip link con destino #main-content', () => {
    renderWithProviders(
      <AppLayout currentPath="/crm">
        <div>Contenido de prueba</div>
      </AppLayout>,
      { initialPath: '/crm' },
    )

    const skipLink = screen.getByRole('link', { name: 'Saltar al contenido principal' })
    expect(skipLink).toBeInTheDocument()
    expect(skipLink).toHaveAttribute('href', '#main-content')
  })

  it('renderiza el elemento main con id="main-content" y tabIndex={-1}', () => {
    renderWithProviders(
      <AppLayout currentPath="/crm">
        <div>Contenido</div>
      </AppLayout>,
      { initialPath: '/crm' },
    )

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabIndex', '-1')
  })

  it('renderiza la barra lateral con aria-current en el ítem activo', () => {
    renderWithProviders(
      <AppLayout currentPath="/crm">
        <div>Contenido CRM</div>
      </AppLayout>,
      { initialPath: '/crm' },
    )

    const crmLink = screen.getByRole('link', { name: 'Clientes' })
    expect(crmLink).toHaveAttribute('aria-current', 'page')
  })

  it('renderiza la barra superior con buscador expandible a la derecha y subsecciones solo en resumen', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <AppLayout currentPath="/crm">
        <div>Contenido CRM</div>
      </AppLayout>,
      { initialPath: '/crm' },
    )

    expect(screen.getByRole('banner', { name: 'Barra superior' })).toBeInTheDocument()
    expect(screen.queryByRole('tablist', { name: 'Subsecciones del resumen' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir buscador' }))
    const search = screen.getByLabelText(/Buscar clientes, facturas, transacciones/i)
    expect(search).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: /Estado de conexión/i })).not.toBeInTheDocument()
  })

  it('PlaceholderPage renderiza el PageHeader y Card con EmptyState conforme a arquitectura', () => {
    renderWithProviders(
      <AppLayout currentPath="/projects">
        <PlaceholderPage
          title="Proyectos"
          description="Seguimiento y ejecución de entregables"
        />
      </AppLayout>,
      { initialPath: '/projects' },
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Proyectos' })).toBeInTheDocument()
    expect(screen.getByText('Seguimiento y ejecución de entregables')).toBeInTheDocument()
    expect(screen.getByText('Módulo en desarrollo')).toBeInTheDocument()
  })
})
