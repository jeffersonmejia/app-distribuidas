import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { ModuleBar } from './ModuleBar'
import { cleanupSessionTestState, renderWithProviders } from '../../../test/renderWithProviders'

describe('ModuleBar', () => {
  beforeEach(() => {
    cleanupSessionTestState()
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('siempre muestra el chip de organización y el indicador Online', () => {
    renderWithProviders(<ModuleBar organizationRuc="0190123456001" />, { initialPath: '/' })

    expect(screen.getByRole('banner', { name: 'Barra del módulo' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Organización actual/i)).toBeInTheDocument()
    expect(screen.getByText('RUC 0190123456001')).toBeInTheDocument()

    const status = screen.getByRole('status', { name: /Estado de conexión/i })
    expect(status).toHaveTextContent('Online')

    fireEvent(window, new Event('offline'))
    expect(status).toHaveTextContent('Sin conexión')

    fireEvent(window, new Event('online'))
    expect(status).toHaveTextContent('Online')
  })

  it('abre búsqueda global tipo Instagram al pulsar la lupa y filtra módulos y configuraciones', () => {
    const { unmount } = renderWithProviders(<ModuleBar showGlobalSearch />, { initialPath: '/' })

    const searchBtn = screen.getByRole('button', { name: /Buscar en el sistema/i })
    expect(searchBtn).toBeEnabled()

    fireEvent.click(searchBtn)
    const searchInput = screen.getByRole('searchbox', { name: /Buscar módulos, submódulos o configuraciones/i })
    expect(searchInput).toBeInTheDocument()
    expect(screen.queryByLabelText(/Organización actual/i)).not.toBeInTheDocument()

    fireEvent.change(searchInput, { target: { value: 'logo' } })
    expect(screen.getByRole('option', { name: /Datos de la organización y Logo/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByLabelText(/Organización actual/i)).toBeInTheDocument()

    unmount()

    renderWithProviders(<ModuleBar />, { initialPath: '/' })
    expect(screen.queryByRole('button', { name: /Buscar en el sistema/i })).not.toBeInTheDocument()
    expect(screen.getByRole('status', { name: /Estado de conexión/i })).toHaveTextContent('Online')
  })

  it('conserva el chip y el estado cuando el módulo no tiene pestañas', () => {
    renderWithProviders(<ModuleBar />, { initialPath: '/' })

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Organización actual/i)).toBeInTheDocument()
    expect(screen.getByRole('status', { name: /Estado de conexión/i })).toBeInTheDocument()
  })

  it('permite alternar modo oscuro mate con switch tipo iPhone y elegir color en burbujas', () => {
    renderWithProviders(<ModuleBar />, { initialPath: '/' })

    const darkSwitch = screen.getByRole('switch', { name: /modo oscuro/i })
    expect(darkSwitch).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(darkSwitch)
    expect(darkSwitch).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar color de tema' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Esmeralda' }))
    expect(document.documentElement.dataset.accent).toBe('emerald')

    fireEvent.click(screen.getByRole('button', { name: 'Opciones de accesibilidad' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Daltonismo Rojo-Verde/i }))
    expect(document.documentElement.dataset.colorVision).toBe('protanopia')

    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /Subrayar enlaces/i }))
    expect(document.documentElement.dataset.a11yUnderline).toBe('true')

    fireEvent.click(screen.getByRole('tab', { name: 'Voz' }))
    const talkbackToggle = screen.getByRole('menuitemcheckbox', { name: /Activar voz al tocar o enfocar/i })
    fireEvent.click(talkbackToggle)
    expect(talkbackToggle).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Leer pantalla' })).toBeInTheDocument()
  })

  it('oculta y desactiva la guía del módulo en versión móvil', () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 })
    try {
      renderWithProviders(<ModuleBar />, { initialPath: '/' })
      expect(screen.queryByRole('group', { name: 'Guía del módulo' })).not.toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalWidth })
    }
  })
})
