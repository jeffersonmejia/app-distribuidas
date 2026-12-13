// SOLID: SRP — PANTALLA APARTE DE REGISTRO, SELECCIÓN DE PLANES EN SANTO DOMINGO, PAGO PAYPAL SANDBOX Y FACTURA.

import { useEffect, useState, type FormEvent } from 'react'
import { Card, Button, Badge } from '../../../components/ui'
import { Input } from '../../../components/forms'
import { Alert, Spinner } from '../../../components/feedback'
import { useSession } from '../../identity/hooks'
import { useRouter } from '../../../app/router'
import {
  fetchMyOnboardingStatus,
  fetchOnboardingPlans,
  submitOnboardingRegistration,
} from '../services/onboardingApi'
import type {
  MyOnboardingView,
  OnboardingPlanCode,
  OnboardingPlanView,
  OnboardingRequestView,
} from '../types/onboarding'
import './OnboardingPage.css'

export function OnboardingPage() {
  const { user, signOut } = useSession()
  const { navigate } = useRouter()

  const [plans, setPlans] = useState<OnboardingPlanView[]>([])
  const [statusView, setStatusView] = useState<MyOnboardingView | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [organizationName, setOrganizationName] = useState('')
  const [legalName, setLegalName] = useState('')
  const [ruc, setRuc] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('Santo Domingo de los Colorados')
  const [address, setAddress] = useState('')
  const [selectedPlan, setSelectedPlan] = useState<OnboardingPlanCode>('PYME')
  const [submittedRequest, setSubmittedRequest] = useState<OnboardingRequestView | null>(null)

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [loadedPlans, myStatus] = await Promise.all([
          fetchOnboardingPlans(),
          fetchMyOnboardingStatus(),
        ])
        if (!ignore) {
          setPlans(loadedPlans)
          setStatusView(myStatus)
          if (myStatus.latestRequest) {
            setSubmittedRequest(myStatus.latestRequest)
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el registro inicial.')
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    void load()
    return () => {
      ignore = true
    }
  }, [])

  const activePlan = plans.find((p) => p.code === selectedPlan)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (!/^[0-9]{13}$/.test(ruc.trim())) {
      setError('El RUC debe tener exactamente 13 dígitos numéricos.')
      return
    }
    if (!organizationName.trim() || !legalName.trim() || !phone.trim() || !address.trim()) {
      setError('Completa todos los datos de tu organización antes de pagar.')
      return
    }

    setSubmitting(true)
    try {
      const created = await submitOnboardingRegistration({
        applicantEmail: user?.email ?? 'usuario@erp.local',
        organizationName: organizationName.trim(),
        legalName: legalName.trim(),
        ruc: ruc.trim(),
        phone: phone.trim(),
        city: city.trim() || 'Santo Domingo de los Colorados',
        address: address.trim(),
        planCode: selectedPlan,
      })
      setSubmittedRequest(created)
      setStatusView((prev) =>
        prev
          ? { ...prev, currentBalance: created.sandboxBalanceAfter, latestRequest: created }
          : null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar el pago en PayPal Sandbox.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  const currentBalance = submittedRequest?.sandboxBalanceAfter ?? statusView?.currentBalance ?? '5000.00'
  const payerEmail = submittedRequest?.paypalPayerEmail ?? statusView?.paypalPayerEmail ?? 'sb-ge3h252241612@business.example.com'

  return (
    <main className="onboarding-screen">
      <div className="onboarding-container">
        <header className="onboarding-header">
          <div className="onboarding-brand">
            <h1 className="onboarding-brand__title">Registro de organización — Nexo ERP + CRM</h1>
            <p className="onboarding-brand__subtitle">
              Sesión verificada: <strong>{user?.email}</strong> · Zona de registro aislada (requiere aprobación administrativa)
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={() => void handleLogout()}>
            Cerrar sesión
          </Button>
        </header>

        <section className="onboarding-wallet" aria-label="Billetera PayPal Sandbox">
          <div>
            <p className="onboarding-wallet__label">Saldo real disponible · PayPal Sandbox ({payerEmail})</p>
            <p className="onboarding-wallet__amount">${currentBalance} USD</p>
          </div>
          <div>
            <p className="onboarding-wallet__label">Cuenta global PayPal Sandbox (sin límite artificial)</p>
            <p className="onboarding-wallet__label">Débito automático verificado vía PayPal Sandbox API v2</p>
          </div>
        </section>

        {error ? (
          <Alert variant="error" title="Atención">
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <Card>
            <Spinner size="md" label="Cargando planes y estado de cuenta..." />
          </Card>
        ) : submittedRequest ? (
          <Card>
            <div className="onboarding-invoice">
              <div className="onboarding-invoice__header">
                <div>
                  <h2 style={{ margin: 0 }}>Comprobante / Factura de suscripción</h2>
                  <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)' }}>
                    Factura N.º <strong>{submittedRequest.invoiceNumber}</strong> · Orden PayPal Sandbox:{' '}
                    <strong>{submittedRequest.paypalOrderId}</strong>
                  </p>
                </div>
                <Badge
                  variant={
                    submittedRequest.status === 'APPROVED'
                      ? 'success'
                      : submittedRequest.status === 'REJECTED'
                        ? 'error'
                        : 'warning'
                  }
                >
                  {submittedRequest.status === 'APPROVED'
                    ? 'Aprobada'
                    : submittedRequest.status === 'REJECTED'
                      ? 'Desaprobada'
                      : 'Pendiente de aprobación'}
                </Badge>
              </div>

              {submittedRequest.status === 'PENDING_APPROVAL' ? (
                <Alert variant="info" title="Pago confirmado — Esperando aprobación del administrador">
                  Tu pago en PayPal Sandbox fue debitado correctamente. El administrador (jefferson@admin.com) revisará tu solicitud para activar tu organización aislada.
                </Alert>
              ) : submittedRequest.status === 'REJECTED' ? (
                <Alert variant="error" title="Solicitud desaprobada">
                  {submittedRequest.reviewNotes || 'El administrador desaprobó esta solicitud. Puedes corregir tus datos y enviar una nueva.'}
                </Alert>
              ) : (
                <Alert variant="success" title="¡Cuenta aprobada!">
                  Tu organización fue aprobada. Vuelve a iniciar sesión para ingresar a tu panel ERP + CRM.
                </Alert>
              )}

              <div className="onboarding-invoice__grid">
                <div><strong>Organización:</strong> {submittedRequest.organizationName}</div>
                <div><strong>Razón social:</strong> {submittedRequest.legalName}</div>
                <div><strong>RUC:</strong> {submittedRequest.ruc}</div>
                <div><strong>Ciudad:</strong> {submittedRequest.city}</div>
                <div><strong>Dirección:</strong> {submittedRequest.address}</div>
                <div><strong>Plan contratado:</strong> {submittedRequest.planName}</div>
                <div><strong>Cuenta PayPal Sandbox:</strong> {submittedRequest.paypalPayerEmail}</div>
                <div><strong>Saldo anterior Sandbox:</strong> ${submittedRequest.sandboxBalanceBefore} USD</div>
              </div>

              <div className="onboarding-invoice__totals">
                <div className="onboarding-invoice__row">
                  <span>Subtotal mensual</span>
                  <span>${submittedRequest.subtotalAmount} USD</span>
                </div>
                <div className="onboarding-invoice__row">
                  <span>IVA Ecuador (15%)</span>
                  <span>${submittedRequest.taxAmount} USD</span>
                </div>
                <div className="onboarding-invoice__row onboarding-invoice__row--total">
                  <span>Total debitado (PayPal Sandbox)</span>
                  <span>${submittedRequest.totalAmount} USD</span>
                </div>
                <div className="onboarding-invoice__row" style={{ color: '#047857', fontWeight: 700 }}>
                  <span>Saldo actual disponible</span>
                  <span>${submittedRequest.sandboxBalanceAfter} USD</span>
                </div>
              </div>

              <div className="onboarding-actions">
                {submittedRequest.status === 'REJECTED' ? (
                  <Button type="button" variant="primary" onClick={() => setSubmittedRequest(null)}>
                    Enviar nueva solicitud
                  </Button>
                ) : null}
                <Button type="button" variant="secondary" onClick={() => void handleLogout()}>
                  Volver al inicio de sesión
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <Card>
              <h2 style={{ marginTop: 0 }}>1. Datos de tu empresa</h2>
              <div className="onboarding-grid-form">
                <Input
                  id="org-name"
                  label="Nombre comercial"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Ej. Ferretería Tsáchila"
                  required
                />
                <Input
                  id="org-legal"
                  label="Razón social"
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="Ej. Comercial Tsáchila S.A.S."
                  required
                />
                <Input
                  id="org-ruc"
                  label="RUC (13 dígitos)"
                  value={ruc}
                  onChange={(e) => setRuc(e.target.value)}
                  placeholder="2390012345001"
                  maxLength={13}
                  required
                />
                <Input
                  id="org-phone"
                  label="Teléfono de contacto"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0991234567"
                  required
                />
                <Input
                  id="org-city"
                  label="Ciudad"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  id="org-address"
                  label="Dirección fiscal"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Av. Quito y Av. Tsáchila"
                  required
                />
              </div>
            </Card>

            <Card>
              <h2 style={{ marginTop: 0 }}>2. Elige tu plan (Santo Domingo de los Colorados, USD + IVA 15%)</h2>
              <div className="onboarding-plans">
                {plans.map((plan) => {
                  const isSelected = plan.code === selectedPlan
                  return (
                    <button
                      key={plan.code}
                      type="button"
                      className={`onboarding-plan-card ${isSelected ? 'onboarding-plan-card--selected' : ''}`}
                      onClick={() => setSelectedPlan(plan.code)}
                    >
                      <div className="onboarding-plan-card__head">
                        <h3 className="onboarding-plan-card__name">{plan.name}</h3>
                        {plan.recommended ? <Badge variant="info">Recomendado</Badge> : null}
                      </div>
                      <p className="onboarding-plan-card__price">${plan.subtotal}/mes</p>
                      <p className="onboarding-plan-card__tax">
                        + IVA 15% (${plan.taxAmount}) = <strong>${plan.total} USD</strong>
                      </p>
                      <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {plan.description}
                      </p>
                      <ul className="onboarding-plan-card__features">
                        {plan.features.map((feat) => (
                          <li key={feat}>{feat}</li>
                        ))}
                      </ul>
                    </button>
                  )
                })}
              </div>
            </Card>

            <div className="onboarding-actions">
              <Button type="submit" variant="primary" disabled={submitting || !activePlan} isLoading={submitting}>
                {submitting
                  ? 'Procesando pago en PayPal Sandbox...'
                  : `Pagar $${activePlan?.total ?? '0.00'} USD con PayPal Sandbox y enviar solicitud`}
              </Button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
