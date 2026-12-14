import { useState, type FormEvent } from 'react'
import { Input } from '../../../components/forms'
import { Button } from '../../../components/ui'
import { Alert } from '../../../components/feedback'
import { useSession } from '../hooks'
import { useRouter } from '../../../app/router'
import { LoginPreviewCard } from '../components/LoginPreviewCard'
import { SessionApiError, type AuthProvider } from '../services'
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
  return open ? (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

type SubmitTarget = 'credentials' | AuthProvider | null

function LoginPage() {
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [rememberMe, setRememberMe] = useState<boolean>(readRememberPreference)
  const [submittingTarget, setSubmittingTarget] = useState<SubmitTarget>(null)
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null)
  const { signIn, signInWithProvider } = useSession()
  const { navigate } = useRouter()

  const isBusy = submittingTarget !== null

  function handleRememberChange(checked: boolean) {
    setRememberMe(checked)
    writeRememberPreference(checked)
  }

  function handleForgotPassword() {
    setErrorMessage(null)
    setRecoveryNotice(
      'Recuperación simulada: si tu correo pertenece a una cuenta activa, recibirás instrucciones (no se envían correos reales).',
    )
    setNotice('Se mostró la información de recuperación de contraseña.')
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isBusy) return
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

        {/* Encabezado de texto */}
        <div className="login-brand-copy">
          <h1 id="login-brand-heading" className="login-brand-heading">
            Gestiona tu organización en un solo lugar
          </h1>
          <p className="login-brand-subheading">
            Controla contabilidad, clientes, inventario y ventas desde un solo panel.
          </p>
        </div>

        <div className="login-perspective" aria-hidden="true">
          <LoginPreviewCard />
        </div>

        <div className="login-brand-pill" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Plataforma empresarial unificada</span>
        </div>
      </section>

      {/* ── TARJETA DERECHA: Formulario ── */}
      <section className="login-form-card" aria-labelledby="login-title">
        {/* Logo + nombre */}
        <header className="login-logo-header">
          <div className="login-logo-mark" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <p className="login-logo-name">ERP + CRM</p>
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
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {recoveryNotice ? (
              <p className="login-recovery-info">{recoveryNotice}</p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={isBusy}
              isLoading={submittingTarget === 'credentials'}
            >
              {submittingTarget === 'credentials' ? 'Iniciando sesión...' : 'Iniciar sesión →'}
            </Button>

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

          {/* Aviso de estado */}
          <p role="status" aria-live="polite" className="login-notice">
            {notice || 'Inicia sesión con tu correo o continúa con Google o Microsoft.'}
          </p>
        </div>

        {/* Pie */}
        <footer className="login-footer">
          <span>� 2026 ERP + CRM</span>
        </footer>
      </section>
      </div>
    </main>
  )
}

export default LoginPage
