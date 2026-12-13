import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ModuleTabs, type ModuleTabItem } from '../../../components/navigation/ModuleTabs'
import { ModuleLayout } from './ModuleLayout'

const TABS: ModuleTabItem<'uno' | 'dos'>[] = [
  { id: 'uno', label: 'Uno' },
  { id: 'dos', label: 'Dos' },
]

function Harness() {
  const [active, setActive] = useState<'uno' | 'dos'>('uno')
  return (
    <ModuleLayout
      idPrefix="test-mod"
      activeTabId={active}
      tabs={<ModuleTabs tabs={TABS} activeTab={active} onChange={setActive} idPrefix="test-mod" />}
    >
      <div>{active === 'uno' ? 'Panel uno' : 'Panel dos'}</div>
    </ModuleLayout>
  )
}

describe('ModuleLayout', () => {
  it('ubica las pestañas arriba y vincula el tabpanel activo', async () => {
    const user = userEvent.setup()
    render(<Harness />)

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

  it('renderiza contenido en vista única cuando no recibe pestañas', () => {
    render(
      <ModuleLayout>
        <div>Contenido único</div>
      </ModuleLayout>,
    )

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument()
    expect(screen.getByText('Contenido único')).toBeInTheDocument()
  })
})
