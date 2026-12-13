import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RouterProvider } from '../../../app/router'
import { SessionProvider } from '../context'
import { SessionApiError, type SessionRepository } from '../services'
import { AuthCallbackPage } from './AuthCallbackPage'

describe('AuthCallbackPage', () => {
  it('completes OIDC callback and navigates to home on success', async () => {
    const repo: SessionRepository = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      getCurrentTenant: vi.fn().mockResolvedValue(null),
      completeOidcLogin: vi.fn().mockResolvedValue({
        id: 'actor-1',
        fullName: 'Admin Local',
        email: 'admin@erp-local.test',
        role: 'Usuario autorizado',
        initials: 'AL',
        tenantId: 'tnt-1',
        tenantName: 'Org 1',
      }),
      signOut: vi.fn().mockResolvedValue(undefined),
    }

    render(
      <SessionProvider repository={repo}>
        <RouterProvider initialPath="/auth/callback">
          <AuthCallbackPage />
        </RouterProvider>
      </SessionProvider>,
    )

    await waitFor(() => {
      expect(repo.completeOidcLogin).toHaveBeenCalledTimes(1)
    })
  })

  it('shows error alert when OIDC callback fails', async () => {
    const repo: SessionRepository = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      getCurrentTenant: vi.fn().mockResolvedValue(null),
      completeOidcLogin: vi.fn().mockRejectedValue(new SessionApiError('Estado inválido.', 'unauthorized')),
      signOut: vi.fn().mockResolvedValue(undefined),
    }

    render(
      <SessionProvider repository={repo}>
        <RouterProvider initialPath="/auth/callback">
          <AuthCallbackPage />
        </RouterProvider>
      </SessionProvider>,
    )

    expect(await screen.findByText('Estado inválido.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /volver a iniciar sesión/i })).toBeInTheDocument()
  })
})
