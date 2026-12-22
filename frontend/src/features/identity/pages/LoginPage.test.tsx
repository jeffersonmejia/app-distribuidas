import { screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import LoginPage from './LoginPage'
import {
  SessionApiError,
  setSessionRepository,
  type SessionRepository,
} from '../services'
import { renderWithProviders, cleanupSessionTestState } from '../../../test/renderWithProviders'

describe('LoginPage', () => {
  beforeEach(() => {
    cleanupSessionTestState()
    localStorage.removeItem('app_remember_me_pref')
    localStorage.removeItem('erp_login_autoexplain_enabled')
    setSessionRepository(null)
    window.history.replaceState({}, '', '/login')
  })

  afterEach(() => {
    cleanupSessionTestState()
    localStorage.removeItem('app_remember_me_pref')
    localStorage.removeItem('erp_login_autoexplain_enabled')
    setSessionRepository(null)
    window.history.replaceState({}, '', '/')
  })

  it('renderiza la tarjeta derecha con el formulario', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })

  it('contiene el campo de correo electrónico', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument()
  })

  it('contiene el campo de contraseña', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByLabelText('Contraseña', { selector: 'input' })).toBeInTheDocument()
  })

  it('el campo de correo electrónico está habilitado y acepta texto', async () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const input = screen.getByLabelText(/correo electrónico/i)
    expect(input).not.toBeDisabled()
    await userEvent.type(input, 'test@empresa.com')
    expect(input).toHaveValue('test@empresa.com')
  })

  it('el campo de contraseña está habilitado y acepta texto', async () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const input = screen.getByLabelText('Contraseña', { selector: 'input' })
    expect(input).not.toBeDisabled()
    await userEvent.type(input, 'secret123')
    expect(input).toHaveValue('secret123')
  })

  it('existe el botón "Mostrar contraseña" y es un button', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const btn = screen.getByRole('button', { name: /mostrar contraseña/i })
    expect(btn.tagName).toBe('BUTTON')
  })

  it('el botón "Iniciar sesión" está habilitado', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const btn = screen.getByRole('button', { name: /iniciar sesión/i })
    expect(btn).not.toBeDisabled()
  })

  it('habilita Google y Microsoft y permite iniciar sesión simulada con estado de carga', async () => {
    const user = userEvent.setup()
    let resolveSignIn!: (userVal: Awaited<ReturnType<NonNullable<SessionRepository['signInWithProvider']>>>) => void
    const pendingPromise = new Promise<Awaited<ReturnType<NonNullable<SessionRepository['signInWithProvider']>>>>(
      (resolve) => {
        resolveSignIn = resolve
      },
    )

    const repo: SessionRepository = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      getCurrentTenant: vi.fn().mockResolvedValue({
        id: 'tnt-andina-001',
        name: 'Andina Importaciones S.A.',
      }),
      signIn: vi.fn(),
      signInWithProvider: vi.fn(() => pendingPromise),
      signOut: vi.fn(),
    }
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false, repository: repo })

    const googleBtn = screen.getByRole('button', { name: /google/i })
    const microsoftBtn = screen.getByRole('button', { name: /microsoft/i })
    expect(googleBtn).toBeEnabled()
    expect(microsoftBtn).toBeEnabled()
    expect(screen.queryByText(/El proveedor de identidad aún no está configurado/i)).not.toBeInTheDocument()

    await user.click(googleBtn)

    expect(googleBtn).toHaveAttribute('aria-busy', 'true')
    expect(googleBtn).toBeDisabled()
    expect(microsoftBtn).toBeDisabled()
    expect(repo.signInWithProvider).toHaveBeenCalledWith('google')

    resolveSignIn({
      id: 'usr-1',
      fullName: 'Carlos Alberto Mendoza',
      email: 'carlos.mendoza@ficcion.test',
      role: 'Administrador Comercial',
      initials: 'CM',
      tenantId: 'tnt-andina-001',
      tenantName: 'Andina Importaciones S.A.',
    })

    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
    })
  })

  it('muestra error seguro en role="alert" cuando VITE_DATA_SOURCE=api rechaza el login con proveedor', async () => {
    const user = userEvent.setup()
    const repo: SessionRepository = {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      getCurrentTenant: vi.fn().mockResolvedValue(null),
      signInWithProvider: vi.fn().mockRejectedValue(
        new SessionApiError('Servicio de identidad en backend no disponible todavía.', 'service_unavailable'),
      ),
      signOut: vi.fn(),
    }
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false, repository: repo })

    await user.click(screen.getByRole('button', { name: /microsoft/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/no disponible todavía/i)
    expect(window.location.pathname).toBe('/login')
  })

  it('"¿Olvidaste tu contraseña?" solicita correo si está vacío y envía recuperación real al backend', async () => {
    const user = userEvent.setup()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message:
            'Si el correo pertenece a una cuenta activa, hemos enviado las instrucciones de recuperación a tu bandeja de entrada.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })

    const forgotBtn = screen.getByRole('button', { name: /olvidaste tu contraseña/i })
    expect(forgotBtn).toBeEnabled()
    await user.click(forgotBtn)

    expect(screen.getByRole('alert')).toHaveTextContent(/ingresa tu correo electrónico/i)
    expect(fetchSpy).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/correo electrónico/i), 'usuario@outlook.com')
    await user.click(forgotBtn)

    expect(await screen.findByText(/hemos enviado las instrucciones de recuperación/i)).toBeInTheDocument()
    expect(screen.queryByText(/Recuperación simulada/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Se mostró la información de recuperación/i)).not.toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/identity/password-recovery'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'usuario@outlook.com' }),
      }),
    )
    fetchSpy.mockRestore()
  })

  it('el checkbox "Recordarme" guarda únicamente la preferencia sin credenciales', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })

    const checkbox = screen.getByRole('checkbox', { name: /recordarme/i })
    expect(checkbox).toBeEnabled()
    expect(checkbox).not.toBeChecked()

    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(localStorage.getItem('app_remember_me_pref')).toBe('true')
  })

  it('existe un elemento role="status" (aviso de IdP)', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('el aviso de estado tiene aria-live="polite"', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  describe('envío del formulario', () => {
    let fetchSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response())
    })

    afterEach(() => {
      fetchSpy.mockRestore()
    })

    it('NO llama a fetch al enviar el formulario', () => {
      renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
      const form = document.querySelector('form')!
      fireEvent.submit(form)
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it('muestra el aviso de sesión iniciada o IdP en role="status" al enviar', async () => {
      renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
      const form = document.querySelector('form')!
      fireEvent.submit(form)
      const notice = screen.getByRole('status')
      expect(notice).toBeInTheDocument()
    })
  })

  it('la sección de branding (tarjeta izquierda) está presente', () => {
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const brandSection = document.querySelector('.login-brand-card')
    expect(brandSection).toBeInTheDocument()
  })

  it('la tarjeta de vista previa es decorativa y no agrega controles al formulario', () => {
    const { container } = renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    const preview = container.querySelector('.login-preview')
    expect(preview).toBeInTheDocument()
    expect(preview?.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(preview?.querySelectorAll('button, a[href], input, select, textarea')).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: /iniciar sesi\u00f3n/i })).toHaveLength(1)
  })

  it('permite login normal y federado en modo OIDC y resetea estado en pageshow', async () => {
    vi.stubEnv('VITE_OIDC_ISSUER', 'https://kc.example.test/realms/erp-local')
    vi.stubEnv('VITE_OIDC_CLIENT_ID', 'erp-frontend')
    try {
      const user = userEvent.setup()
      const repo: SessionRepository = {
        getCurrentUser: vi.fn().mockResolvedValue(null),
        getCurrentTenant: vi.fn().mockResolvedValue(null),
        signIn: vi.fn(() => new Promise<never>(() => { /* redirect */ })),
        signInWithProvider: vi.fn(() => new Promise<never>(() => { /* redirect */ })),
        signOut: vi.fn(),
      }
      renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false, repository: repo })

      const submitBtn = screen.getByRole('button', { name: /iniciar sesi\u00f3n/i })
      expect(submitBtn).toBeEnabled()
      expect(screen.queryByText(/solo se permite acceso con google o microsoft/i)).not.toBeInTheDocument()

      await user.click(submitBtn)
      expect(repo.signIn).toHaveBeenCalledTimes(1)
      expect(submitBtn).toBeDisabled()

      fireEvent(window, new Event('pageshow'))
      expect(submitBtn).toBeEnabled()

      const googleBtn = screen.getByRole('button', { name: /google/i })
      await user.click(googleBtn)
      expect(googleBtn).toBeDisabled()

      fireEvent(window, new Event('pageshow'))
      expect(googleBtn).toBeEnabled()
      expect(submitBtn).toBeEnabled()
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('recorre móvil, tablet y escritorio en el showcase QR con ritmo pausado sin desmontar el QR', () => {
    vi.useFakeTimers()
    try {
      const { container } = renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })

      // Avanzar las 11 escenas de MacBook (incluyendo Guía en 2 secciones + Daltonismo + Voz)
      for (const ms of [2200, 2200, 1100, 2200, 2200, 1800, 2700, 2700, 1400, 2700, 2600]) {
        act(() => {
          vi.advanceTimersByTime(ms)
        })
      }

      const qrShowcase = container.querySelector('.device-qr-showcase')
      expect(qrShowcase).toHaveAttribute('data-qr-device', 'mobile')
      const qrImg = container.querySelector('.device-qr-img')
      expect(qrImg).toBeInTheDocument()

      // Después de 2600ms sigue en móvil (cada dispositivo QR dura 4200ms)
      act(() => {
        vi.advanceTimersByTime(2600)
      })
      expect(container.querySelector('.device-qr-showcase')).toHaveAttribute('data-qr-device', 'mobile')

      // Completa los 4200ms y pasa a tablet manteniendo el mismo nodo QR
      act(() => {
        vi.advanceTimersByTime(1600)
      })
      expect(container.querySelector('.device-qr-showcase')).toHaveAttribute('data-qr-device', 'tablet')
      expect(container.querySelector('.device-qr-img')).toBe(qrImg)

      // Completa los 4200ms en tablet y pasa a escritorio manteniendo el mismo nodo QR y sin activar dark mode
      act(() => {
        vi.advanceTimersByTime(4200)
      })
      expect(container.querySelector('.device-qr-showcase')).toHaveAttribute('data-qr-device', 'desktop')
      expect(container.querySelector('.device-qr-img')).toBe(qrImg)
      expect(container.querySelector('.login-screen')).toHaveAttribute('data-login-dark', 'false')
    } finally {
      vi.useRealTimers()
    }
  })

  it('el toggle de autoayuda inicia activo, persiste en localStorage y detiene la animación al desactivarlo', async () => {
    const user = userEvent.setup()
    const { unmount } = renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })

    const toggle = screen.getByRole('switch', { name: /autoayuda/i })
    expect(toggle).toHaveAttribute('aria-checked', 'true')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(localStorage.getItem('erp_login_autoexplain_enabled')).toBe('false')

    // Al volver a montar respeta el valor persistido en localStorage
    unmount()
    renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
    expect(screen.getByRole('switch', { name: /autoayuda/i })).toHaveAttribute('aria-checked', 'false')
  })

  it('en versión móvil desactiva la animación de autoayuda y no altera el tema del login', () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 })
    vi.useFakeTimers()
    try {
      const { container } = renderWithProviders(<LoginPage />, { initialPath: '/login', authenticated: false })
      expect(container.querySelector('.login-screen')).not.toHaveAttribute('data-login-dark')

      act(() => {
        vi.advanceTimersByTime(15000)
      })
      expect(container.querySelector('.login-screen')).not.toHaveAttribute('data-login-dark')
    } finally {
      vi.useRealTimers()
      Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalWidth })
    }
  })
})
