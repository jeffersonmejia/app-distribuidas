import { useEffect, useState, type FormEvent } from 'react'
import { Input } from '../../../components/forms'
import { Button } from '../../../components/ui'
import { Alert } from '../../../components/feedback'
import { useSession } from '../hooks'
import { useRouter } from '../../../app/router'
import { LoginPreviewCard } from '../components/LoginPreviewCard'
import { isOidcConfigured, SessionApiError, type AuthProvider } from '../services'
import './LoginPage.css'

const REMEMBER_PREF_KEY = 'app_remember_me_pref'

function readRememberPreference(): boolean {
  try {
    return localStorage.getItem(REMEMBER_PREF_KEY) === 'true'
  } catch {
    return false
  }
}

function writeRememberPreference(value: boolean): void {
  try {
    localStorage.setItem(REMEMBER_PREF_KEY, value ? 'true' : 'false')
  } catch {
    // Si localStorage falla se conserva solo en memoria
  }
}

// SOLID: SRP — ESTA PÁGINA SE ENCARGA EXCLUSIVAMENTE DE RENDERIZAR LA PANTALLA DE INICIO DE SESIÓN.

function EyeIcon({ open }: { open: boolean }) {
  // SF Symbols iOS 27: eye.slash.fill / eye.fill
  return open ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.5 3.5 20.5 20.5M9.88 9.88a3 3 0 0 0 4.24 4.24M6.34 6.6C4.27 8.05 2.75 10.17 2 12c1.66 4.02 5.44 6.75 10 6.75 1.85 0 3.6-.45 5.14-1.26M14.7 5.6C13.84 5.38 12.93 5.25 12 5.25c-1.1 0-2.16.16-3.16.47M19.2 15.85C20.55 14.66 21.52 13.38 22 12c-1.18-2.85-3.44-5.12-6.3-6.15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.25 12C3.92 7.98 7.62 5.25 12 5.25S20.08 7.98 21.75 12C20.08 16.02 16.38 18.75 12 18.75S3.92 16.02 2.25 12Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  )
}

type SubmitTarget = 'credentials' | 'recovery' | AuthProvider | null

function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL ?? '').trim()
  if (configured) {
    return configured.replace(/\/+$/, '')
  }
  return ''
}

function LoginPage() {
  const [emailInput, setEmailInput] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [rememberMe, setRememberMe] = useState<boolean>(readRememberPreference)
  const [submittingTarget, setSubmittingTarget] = useState<SubmitTarget>(null)
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null)
  const { signIn, signInWithProvider } = useSession()
  const { navigate } = useRouter()

  const isBusy = submittingTarget !== null
  const isFederatedOnly = isOidcConfigured()

  useEffect(() => {
    const resetSubmitting = () => setSubmittingTarget(null)
    window.addEventListener('pageshow', resetSubmitting)
    return () => window.removeEventListener('pageshow', resetSubmitting)
  }, [])

  function handleRememberChange(checked: boolean) {
    setRememberMe(checked)
    writeRememberPreference(checked)
  }

  async function handleForgotPassword() {
    if (isBusy) return
    setErrorMessage(null)
    setRecoveryNotice(null)
    setNotice('')

    const email = emailInput.trim()
    if (!email || !email.includes('@')) {
      setErrorMessage('Ingresa tu correo electrónico arriba para enviarte las instrucciones de recuperación.')
      return
    }

    setSubmittingTarget('recovery')
    try {
      const response = await fetch(`${resolveApiBaseUrl()}/api/v1/identity/password-recovery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const payload = (await response.json().catch(() => ({}))) as { message?: string }
      if (!response.ok) {
        setErrorMessage(
          payload.message || 'No se pudo enviar el correo de recuperación en este momento. Intenta nuevamente.',
        )
        return
      }
      setRecoveryNotice(
        payload.message ||
          'Si el correo pertenece a una cuenta activa, hemos enviado las instrucciones de recuperación a tu bandeja de entrada.',
      )
    } catch {
      setErrorMessage('No se pudo conectar con el servicio de recuperación. Intenta nuevamente.')
    } finally {
      setSubmittingTarget(null)
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isBusy || isFederatedOnly) return
    setErrorMessage(null)
    setRecoveryNotice(null)
    setSubmittingTarget('credentials')
    try {
      const formData = new FormData(e.currentTarget)
      const email = (formData.get('email') as string) || ''
      await signIn(email)
      setNotice('Sesión iniciada con éxito. Redirigiendo...')
      navigate('/')
    } catch (err) {
      const msg =
        err instanceof SessionApiError
          ? err.message
          : 'No se pudo iniciar sesión en este momento. Intenta nuevamente.'
      setErrorMessage(msg)
      setNotice('')
    } finally {
      setSubmittingTarget(null)
    }
  }

  async function handleProviderSignIn(provider: AuthProvider) {
    if (isBusy) return
    setErrorMessage(null)
    setRecoveryNotice(null)
    setSubmittingTarget(provider)
    try {
      await signInWithProvider(provider)
      setNotice('Sesión iniciada con éxito. Redirigiendo...')
      navigate('/')
    } catch (err) {
      const msg =
        err instanceof SessionApiError
          ? err.message
          : `No se pudo iniciar sesión con ${provider === 'google' ? 'Google' : 'Microsoft'}.`
      setErrorMessage(msg)
      setNotice('')
    } finally {
      setSubmittingTarget(null)
    }
  }

  return (
    <main className="login-screen">
      <div className="login-shell">
      {/* ── TARJETA IZQUIERDA: Branding + Mockup ── */}
      <section className="login-brand-card" aria-labelledby="login-brand-heading">
        <div className="login-brand-surface" aria-hidden="true">
          <div className="login-glow login-glow--top" />
          <div className="login-glow login-glow--bottom" />
        </div>

        <div className="login-perspective">
          <LoginPreviewCard
            heading={
              <div className="login-brand-copy">
                <h1 id="login-brand-heading" className="login-brand-heading">
                  Gestiona tu organización en un solo lugar
                </h1>
              </div>
            }
          />
        </div>
      </section>

      {/* ── TARJETA DERECHA: Formulario Liquid Glass ── */}
      <section className="login-form-card" aria-labelledby="login-title">
        {/* Logo + nombre */}
        <header className="login-logo-header">
          <div className="login-logo-mark" aria-hidden="true">
            {/* SF Symbols iOS 27: square.grid.2x2.fill */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="8" height="8" rx="2.4" />
              <rect x="13" y="3" width="8" height="8" rx="2.4" fillOpacity="0.72" />
              <rect x="3" y="13" width="8" height="8" rx="2.4" fillOpacity="0.72" />
              <rect x="13" y="13" width="8" height="8" rx="2.4" />
            </svg>
          </div>
          <div>
            <p className="login-logo-name">ERP</p>
            <p className="login-logo-desc">Panel de gestión empresarial</p>
          </div>
        </header>

        {/* Formulario centrado */}
        <div className="login-form-wrapper">
          <div className="login-form-intro">
            <h2 id="login-title" className="login-form-title">
              Iniciar sesión
            </h2>
            <p className="login-form-subtitle">
              Bienvenido de nuevo, ingresa tus datos para continuar.
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <Input
              id="email"
              label="Correo electrónico"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nombre@empresa.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
            />

            <Input
              id="password"
              label="Contraseña"
              name="password"
              type={passwordVisible ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              endAdornment={
                <button
                  type="button"
                  className="login-eye-btn"
                  aria-label={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setPasswordVisible((v) => !v)}
                  tabIndex={-1}
                >
                  <EyeIcon open={passwordVisible} />
                </button>
              }
            />

            {/* Recordarme + Olvidaste contraseña */}
            <div className="login-form-row">
              <label className="login-remember">
                <input
                  type="checkbox"
                  name="remember"
                  className="login-remember__checkbox"
                  checked={rememberMe}
                  disabled={isBusy}
                  onChange={(e) => handleRememberChange(e.target.checked)}
                />
                <span>Recordarme</span>
              </label>
              <button
                type="button"
                className="login-forgot"
                disabled={isBusy}
                onClick={handleForgotPassword}
              >
                {submittingTarget === 'recovery' ? 'Enviando correo...' : '¿Olvidaste tu contraseña?'}
              </button>
            </div>

            {recoveryNotice ? (
              <p className="login-recovery-info">{recoveryNotice}</p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={isBusy || isFederatedOnly}
              isLoading={submittingTarget === 'credentials'}
            >
              {submittingTarget === 'credentials' ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </Button>
            {isFederatedOnly ? (
              <p className="login-recovery-info">
                Por el momento solo está habilitada la autenticación federada con Google o Microsoft.
              </p>
            ) : null}

            {/* Separador */}
            <div className="login-divider" aria-hidden="true">
              <span className="login-divider__line" />
              <span className="login-divider__text">o continúa con</span>
              <span className="login-divider__line" />
            </div>

            {/* Botones sociales */}
            <div className="login-social">
              <button
                type="button"
                className="login-social__btn"
                disabled={isBusy}
                aria-busy={submittingTarget === 'google' || undefined}
                onClick={() => void handleProviderSignIn('google')}
              >
                {/* SVG inline Google */}
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>{submittingTarget === 'google' ? 'Conectando...' : 'Google'}</span>
              </button>

              <button
                type="button"
                className="login-social__btn"
                disabled={isBusy}
                aria-busy={submittingTarget === 'microsoft' || undefined}
                onClick={() => void handleProviderSignIn('microsoft')}
              >
                {/* SVG inline Microsoft */}
                <svg width="20" height="20" viewBox="0 0 23 23" aria-hidden="true">
                  <rect x="1" y="1" width="10" height="10" fill="#f25022" />
                  <rect x="12" y="1" width="10" height="10" fill="#7fba00" />
                  <rect x="1" y="12" width="10" height="10" fill="#00a4ef" />
                  <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
                </svg>
                <span>{submittingTarget === 'microsoft' ? 'Conectando...' : 'Microsoft'}</span>
              </button>
            </div>
          </form>

          {errorMessage ? (
            <div className="login-error">
              <Alert variant="error" title="Error de autenticación">
                {errorMessage}
              </Alert>
            </div>
          ) : null}

          <p
            role="status"
            aria-live="polite"
            className={notice ? 'login-notice' : 'login-notice login-notice--empty'}
          >
            {notice}
          </p>
        </div>

        {/* Pie */}
        <footer className="login-footer">
          <span>© 2026 ERP</span>
        </footer>
      </section>
      </div>
    </main>
  )
}

export default LoginPage
