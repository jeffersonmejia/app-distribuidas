import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { TopBar } from './TopBar'
import { cleanupSessionTestState, renderWithProviders } from '../../../test/renderWithProviders'

describe('TopBar', () => {
  beforeEach(() => {
    cleanupSessionTestState()
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('renderiza el buscador como botón de ícono deshabilitado con título Próximamente', () => {
    renderWithProviders(<TopBar organizationRuc="0190123456001" />, { initialPath: '/' })

    const searchBtn = screen.getByRole('button', { name: /Buscar en el sistema/i })
    expect(searchBtn).toBeDisabled()
    expect(searchBtn).toHaveAttribute('title', 'Próximamente')
    expect(screen.getByText('RUC 0190123456001')).toBeInTheDocument()
  })
})
