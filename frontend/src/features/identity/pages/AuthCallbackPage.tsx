// SOLID: SRP — PROCESA EL CALLBACK OIDC PKCE Y REDIRIGE AL PANEL PRINCIPAL.

import { useEffect, useRef, useState } from 'react'
import { useRouter } from '../../../app/router'
import { Button } from '../../../components/ui'
import { Alert } from '../../../components/feedback'
import { useSession } from '../hooks'
import { SessionApiError } from '../services'

export function AuthCallbackPage() {
  const { navigate } = useRouter()
  const { completeOidcCallback } = useSession()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    async function run() {
      try {
        await completeOidcCallback(window.location.search)
        navigate('/', { replace: true })
      } catch (err) {
        const msg =
          err instanceof SessionApiError
            ? err.message
            : 'No se pudo completar el inicio de sesión OIDC.'
        setErrorMessage(msg)
      }
    }

    void run()
  }, [completeOidcCallback, navigate])

  return (
    <main className="login-screen" aria-live="polite">
      <div className="login-form-card" style={{ maxWidth: 460, margin: '4rem auto', padding: '2rem' }}>
        <h1 className="login-form-title">Autenticando sesión…</h1>
        {errorMessage ? (
          <>
            <Alert variant="error" title="No se pudo completar el acceso">
              {errorMessage}
            </Alert>
            <div style={{ marginTop: '1rem' }}>
              <Button type="button" onClick={() => navigate('/login', { replace: true })}>
                Volver a iniciar sesión
              </Button>
            </div>
          </>
        ) : (
          <p className="login-form-subtitle">
            Validando autorización con Keycloak y cargando tu organización…
          </p>
        )}
      </div>
    </main>
  )
}
