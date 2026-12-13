import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RouterProvider } from '../../../app/router'
import { SessionProvider } from '../../identity/context'
import type { SessionRepository } from '../../identity/services'
import { OnboardingPage } from './OnboardingPage'

describe('OnboardingPage (planes Santo Domingo + PayPal Sandbox)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra el saldo simulado de $500.00 y los 3 planes de Santo Domingo de los Colorados', async () => {
    const repo: SessionRepository = {
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 'actor-new',
        fullName: 'Usuario Nuevo',
        email: 'nuevo@empresa.ec',
        role: 'Sin membresía activa',
        initials: 'UN',
        tenantId: '',
        tenantName: 'Sin organización asignada',
      }),
      getCurrentTenant: vi.fn().mockResolvedValue(null),
      signOut: vi.fn().mockResolvedValue(undefined),
    }

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify([
              {
                code: 'EMPRENDEDOR',
                name: 'Plan Emprendedor',
                description: 'Comercios locales',
                subtotal: '19.00',
                taxAmount: '2.85',
                total: '21.85',
                recommended: false,
                features: ['CRM', 'Inventario'],
              },
              {
                code: 'PYME',
                name: 'Plan PYME Crecimiento',
                description: 'Empresas en crecimiento',
                subtotal: '39.00',
                taxAmount: '5.85',
                total: '44.85',
                recommended: true,
                features: ['ERP completo'],
              },
              {
                code: 'EMPRESARIAL',
                name: 'Plan Empresarial Santo Domingo',
                description: 'Multi-sucursal',
                subtotal: '79.00',
                taxAmount: '11.85',
                total: '90.85',
                recommended: false,
                features: ['Marketing SMTP'],
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              simulatedLimit: '500.00',
              currentBalance: '500.00',
              paypalPayerEmail: 'sb-ge3h252241612@business.example.com',
              latestRequest: null,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        ),
    )

    render(
      <SessionProvider repository={repo}>
        <RouterProvider initialPath="/onboarding">
          <OnboardingPage />
        </RouterProvider>
      </SessionProvider>,
    )

    expect(await screen.findByText('$500.00 USD')).toBeInTheDocument()
    expect(screen.getByText('Plan Emprendedor')).toBeInTheDocument()
    expect(screen.getByText('Plan PYME Crecimiento')).toBeInTheDocument()
    expect(screen.getByText('Plan Empresarial Santo Domingo')).toBeInTheDocument()
  })
})
