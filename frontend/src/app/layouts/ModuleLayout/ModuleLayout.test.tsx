import { useState } from 'react'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ModuleTabs, type ModuleTabItem } from '../../../components/navigation/ModuleTabs'
import { cleanupSessionTestState, renderWithProviders } from '../../../test/renderWithProviders'
import { ModuleLayout } from './ModuleLayout'

const TABS: ModuleTabItem<'uno' | 'dos'>[] = [
  { id: 'uno', label: 'Uno' },
  { id: 'dos', label: 'Dos' },
]

function Harness({ showGlobalSearch = false }: { showGlobalSearch?: boolean }) {
  const [active, setActive] = useState<'uno' | 'dos'>('uno')
  return (
    <ModuleLayout
      idPrefix="test-mod"
      activeTabId={active}
      showGlobalSearch={showGlobalSearch}
      tabs={<ModuleTabs tabs={TABS} activeTab={active} onChange={setActive} idPrefix="test-mod" />}
    >
      <div>{active === 'uno' ? 'Panel uno' : 'Panel dos'}</div>
    </ModuleLayout>
  )
}

describe('ModuleLayout', () => {
  afterEach(() => {
    cleanupSessionTestState()
  })

  it('ubica las pestañas dentro de la barra única y vincula el tabpanel activo', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Harness />, { initialPath: '/' })

    const bar = screen.getByRole('banner', { name: 'Barra del módulo' })
    expect(bar).toContainElement(screen.getByRole('tablist'))
    expect(screen.getByRole('status', { name: /Estado de conexión/i })).toBeInTheDocument()

    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAttribute('id', 'test-mod-panel-uno')
    expect(panel).toHaveAttribute('aria-labelledby', 'test-mod-tab-uno')
    expect(panel).toHaveTextContent('Panel uno')

    await user.click(screen.getByRole('tab', { name: 'Dos' }))

    const updatedPanel = screen.getByRole('tabpanel')
    expect(updatedPanel).toHaveAttribute('id', 'test-mod-panel-dos')
    expect(updatedPanel).toHaveAttribute('aria-labelledby', 'test-mod-tab-dos')
    expect(updatedPanel).toHaveTextContent('Panel dos')
  })

  it('renderiza contenido en vista única cuando no recibe pestañas pero conserva la barra', () => {
    renderWithProviders(
      <ModuleLayout>
        <div>Contenido único</div>
      </ModuleLayout>,
      { initialPath: '/' },
    )

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument()
    expect(screen.getByText('Contenido único')).toBeInTheDocument()
    expect(screen.getByRole('banner', { name: 'Barra del módulo' })).toBeInTheDocument()
    expect(screen.getByRole('status', { name: /Estado de conexión/i })).toHaveTextContent('Online')
  })

  it('muestra la lupa global solo cuando showGlobalSearch es verdadero', () => {
    const { unmount } = renderWithProviders(<Harness showGlobalSearch />, { initialPath: '/' })
    expect(screen.getByRole('button', { name: /Buscar en el sistema/i })).toBeInTheDocument()
    unmount()

    renderWithProviders(<Harness />, { initialPath: '/' })
    expect(screen.queryByRole('button', { name: /Buscar en el sistema/i })).not.toBeInTheDocument()
  })
})
