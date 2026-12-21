import { describe, it, expect, afterEach } from 'vitest'
import { screen } from '@testing-library/react'
import { AppContent } from '../../App'
import { renderWithProviders, cleanupSessionTestState } from '../../test/renderWithProviders'
import { MOCK_USER } from '../identity/services/sessionMock'
import type { SessionRepository } from '../identity/services/sessionRepository'
import { clearAuthSession, setAuthSession } from '../../lib/sessionStore'

// SOLID: SRP — VERIFICA QUE EL SISTEMA QUEDE CERRADO HASTA TENER EMPRESA Y QUE SE RESPETEN LOS MÓDULOS DEL PLAN.

function repositoryFor(tenantId: string): SessionRepository {
  const user = { ...MOCK_USER, tenantId, tenantName: tenantId ? MOCK_USER.tenantName : '', tenant: undefined }
  return {
    getCurrentUser: async () => user,
    getCurrentTenant: async () => null,
    signOut: async () => undefined,
  }
}

describe('Registro obligatorio en App', () => {
  afterEach(() => {
    clearAuthSession()
    cleanupSessionTestState()
  })

  it('un usuario sin empresa ve el registro con planes y no el sistema', async () => {
    renderWithProviders(<AppContent />, { initialPath: '/crm', repository: repositoryFor('') })

    expect(await screen.findByRole('heading', { name: 'Elige el plan para tu empresa' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Módulos del sistema' })).not.toBeInTheDocument()
  })

  it('un módulo fuera del plan muestra el aviso de plan y no la página', async () => {
    setAuthSession({ accessToken: 'token', tenantId: 'tnt-1', permissions: ['crm:customers:read'] })

    renderWithProviders(<AppContent />, { initialPath: '/marketing', repository: repositoryFor('tnt-1') })

    expect(await screen.findByText('Módulo no incluido en tu plan')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Marketing' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clientes' })).toBeInTheDocument()
  })
})
