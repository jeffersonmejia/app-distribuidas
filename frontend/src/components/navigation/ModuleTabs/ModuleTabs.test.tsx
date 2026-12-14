import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ModuleTabs, type ModuleTabItem } from './ModuleTabs'

const SAMPLE_TABS: ModuleTabItem[] = [
  { id: 'indicadores', label: 'Indicadores' },
  { id: 'operaciones', label: 'Operaciones', count: 5 },
  { id: 'finanzas', label: 'Gestión y Finanzas' },
  { id: 'completa', label: 'Vista completa' },
]

describe('ModuleTabs', () => {
  it('renderiza tablist, pestañas, conteos opcionales y aria-selected', () => {
    render(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="operaciones"
        onChange={vi.fn()}
        ariaLabel="Secciones del panel"
        idPrefix="panel"
      >
        <div>Contenido operaciones</div>
      </ModuleTabs>,
    )

    const tablist = screen.getByRole('tablist', { name: 'Secciones del panel' })
    expect(tablist).toBeInTheDocument()

    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(4)

    expect(tabs[0]).toHaveAttribute('aria-selected', 'false')
    expect(tabs[0]).toHaveAttribute('tabIndex', '-1')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('tabIndex', '0')
    expect(tabs[1]).toHaveClass('module-tabs__tab--active')
    expect(screen.getByText('5')).toBeInTheDocument()

    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAttribute('id', 'panel-panel-operaciones')
    expect(panel).toHaveAttribute('aria-labelledby', 'panel-tab-operaciones')
    expect(tabs[1]).toHaveAttribute('aria-controls', 'panel-panel-operaciones')
    expect(panel).toHaveTextContent('Contenido operaciones')
  })

  it('llama a onChange al hacer clic en una pestaña', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()

    render(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="indicadores"
        onChange={handleChange}
      />,
    )

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))
    expect(handleChange).toHaveBeenCalledTimes(1)
    expect(handleChange).toHaveBeenCalledWith('finanzas')
  })

  it('soporta navegación con teclado: ArrowRight, ArrowLeft, Home y End con wrap', async () => {
    const user = userEvent.setup()
    const handleChange = vi.fn()

    const { rerender } = render(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="indicadores"
        onChange={handleChange}
      />,
    )

    const tabIndicadores = screen.getByRole('tab', { name: 'Indicadores' })
    tabIndicadores.focus()

    await user.keyboard('{ArrowRight}')
    expect(handleChange).toHaveBeenLastCalledWith('operaciones')
    expect(screen.getByRole('tab', { name: /Operaciones/i })).toHaveFocus()

    rerender(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="operaciones"
        onChange={handleChange}
      />,
    )

    await user.keyboard('{End}')
    expect(handleChange).toHaveBeenLastCalledWith('completa')
    expect(screen.getByRole('tab', { name: 'Vista completa' })).toHaveFocus()

    rerender(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="completa"
        onChange={handleChange}
      />,
    )

    await user.keyboard('{ArrowRight}')
    expect(handleChange).toHaveBeenLastCalledWith('indicadores')
    expect(screen.getByRole('tab', { name: 'Indicadores' })).toHaveFocus()

    rerender(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="indicadores"
        onChange={handleChange}
      />,
    )

    await user.keyboard('{ArrowLeft}')
    expect(handleChange).toHaveBeenLastCalledWith('completa')
    expect(screen.getByRole('tab', { name: 'Vista completa' })).toHaveFocus()

    rerender(
      <ModuleTabs
        tabs={SAMPLE_TABS}
        activeTab="completa"
        onChange={handleChange}
      />,
    )

    await user.keyboard('{Home}')
    expect(handleChange).toHaveBeenLastCalledWith('indicadores')
    expect(screen.getByRole('tab', { name: 'Indicadores' })).toHaveFocus()
  })
})
