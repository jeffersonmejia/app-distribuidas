import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CompactModuleHeader } from './CompactModuleHeader'

describe('CompactModuleHeader', () => {
  it('renderiza etiqueta, título h1 y subtítulo corto', () => {
    render(
      <CompactModuleHeader
        badgeText="Panel Ejecutivo"
        title="Panel general"
        description="Resumen operativo y financiero"
      />,
    )

    expect(screen.getByText('Panel Ejecutivo')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Panel general' })).toBeInTheDocument()
    expect(screen.getByText('Resumen operativo y financiero')).toBeInTheDocument()
  })

  it('renderiza acciones y buscador opcional cuando se proporcionan', async () => {
    const user = userEvent.setup()
    const handleSearch = vi.fn()

    render(
      <CompactModuleHeader
        title="Clientes"
        searchPlaceholder="Buscar cliente..."
        searchValue=""
        onSearchChange={handleSearch}
        actions={<button type="button">Nuevo cliente</button>}
      />,
    )

    const searchInput = screen.getByRole('searchbox', { name: 'Buscar cliente...' })
    await user.type(searchInput, 'Andina')
    expect(handleSearch).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Nuevo cliente' })).toBeInTheDocument()
  })
})
