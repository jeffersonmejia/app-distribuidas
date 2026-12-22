import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../../components/ui'
import { Input, Select } from '../../../components/forms'
import { Alert, Spinner } from '../../../components/feedback'
import { getBillingRepository, loadPayPalSdk, BillingApiError, type BillingRepository, type PayPalNamespace } from '../services'
import { ECUADOR_PROVINCE_OPTIONS, getCityOptionsForProvince } from '../data/ecuadorLocations'
import type { Checkout, CompanyRegistration, OnboardingStatus, Plan } from '../types/billing'
import { MODULE_LABELS } from '../utils/planAccess'
import './OnboardingPage.css'

// SOLID: SRP — ESTA PÁGINA GUÍA EL REGISTRO OBLIGATORIO DEL PRIMER INGRESO: PLAN → PAGO → DATOS DE EMPRESA.
// NO EXISTE NINGUNA SALIDA HACIA EL SISTEMA HASTA QUE EL BACKEND CREA LA EMPRESA CON EL PAGO VERIFICADO.

export interface OnboardingPageProps {
  userEmail?: string
  repository?: BillingRepository
  onCompleted: () => Promise<void> | void
  onSignOut: () => Promise<void> | void
  loadPayPal?: (clientId: string, currency: string) => Promise<PayPalNamespace>
}

type Stage = 'plan' | 'payment' | 'company' | 'done'

const COUNTRY_OPTIONS = [
  { value: 'EC', label: 'Ecuador' },
  { value: 'CO', label: 'Colombia' },
  { value: 'PE', label: 'Perú' },
  { value: 'MX', label: 'México' },
  { value: 'CL', label: 'Chile' },
  { value: 'AR', label: 'Argentina' },
  { value: 'ES', label: 'España' },
  { value: 'US', label: 'Estados Unidos' },
]

const EMPTY_COMPANY: CompanyRegistration = {
  companyName: '',
  taxId: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  province: '',
  city: '',
  country: 'EC',
  acceptedTerms: false,
}

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })

function formatUsd(amount: number): string {
  return usd.format(amount)
}

type CompanyErrors = Partial<Record<keyof CompanyRegistration, string>>

function validateCompany(company: CompanyRegistration): CompanyErrors {
  const errors: CompanyErrors = {}
  if (!company.companyName.trim()) errors.companyName = 'Ingresa el nombre de la empresa.'
  if (!/^[0-9]{13}$/.test(company.taxId.trim())) errors.taxId = 'El RUC debe tener exactamente 13 dígitos numéricos.'
  if (!company.contactName.trim()) errors.contactName = 'Ingresa el nombre del responsable.'
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(company.contactEmail.trim())) errors.contactEmail = 'Ingresa un correo válido.'
  if (!/^[0-9]{7,10}$/.test(company.contactPhone.trim())) errors.contactPhone = 'Ingresa un teléfono válido de hasta 10 dígitos.'
  if (!company.province.trim()) errors.province = 'Selecciona una provincia.'
  if (!company.city.trim()) errors.city = 'Selecciona una ciudad.'
  if (!company.address.trim()) errors.address = 'Ingresa la dirección.'
  if (!company.acceptedTerms) errors.acceptedTerms = 'Debes leer y aceptar los Términos y Condiciones para continuar.'
  return errors
}

function errorMessage(error: unknown): string {
  return error instanceof BillingApiError ? error.message : 'Ocurrió un error inesperado. Intenta nuevamente.'
}

const PAID_CHECKOUT_STORAGE_KEY = 'erp.billing.paid_checkout'
const CHRISTMAS_DISCOUNT_PCT = 20

function readPersistedPaidCheckout(): Checkout | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null
    const raw = window.sessionStorage.getItem(PAID_CHECKOUT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Checkout>
    if (parsed && typeof parsed.id === 'string' && typeof parsed.planCode === 'string' && parsed.status === 'PAID') {
      return parsed as Checkout
    }
    return null
  } catch {
    return null
  }
}

function writePersistedPaidCheckout(checkout: Checkout | null): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return
    if (!checkout) {
      window.sessionStorage.removeItem(PAID_CHECKOUT_STORAGE_KEY)
      return
    }
    window.sessionStorage.setItem(PAID_CHECKOUT_STORAGE_KEY, JSON.stringify(checkout))
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

const STEPS: { key: Stage; label: string }[] = [
  { key: 'plan', label: 'Plan' },
  { key: 'payment', label: 'Pago' },
  { key: 'company', label: 'Empresa' },
]

export function OnboardingPage({
  userEmail,
  repository,
  onCompleted,
  onSignOut,
  loadPayPal = loadPayPalSdk,
}: OnboardingPageProps) {
  const [repo] = useState<BillingRepository>(() => repository ?? getBillingRepository())
  const [status, setStatus] = useState<OnboardingStatus | null>(null)
  const [paidCheckout, setPaidCheckout] = useState<Checkout | null>(() => readPersistedPaidCheckout())
  const [stage, setStage] = useState<Stage>(() => (readPersistedPaidCheckout() ? 'company' : 'plan'))
  const [selectedPlan, setSelectedPlan] = useState<string | null>(() => readPersistedPaidCheckout()?.planCode ?? null)
  const [company, setCompany] = useState<CompanyRegistration>(() => ({ ...EMPTY_COMPANY, contactEmail: userEmail ?? '' }))
  const [companyErrors, setCompanyErrors] = useState<CompanyErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const isDemoMode = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim() !== 'api'

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const next = await repo.getStatus()
      setStatus(next)
      if (next.step === 'COMPLETED') {
        writePersistedPaidCheckout(null)
        await onCompleted()
        return
      }
      if (next.step === 'COMPANY_DETAILS' && next.checkout) {
        writePersistedPaidCheckout(next.checkout)
        setPaidCheckout(next.checkout)
        setSelectedPlan(next.checkout.planCode)
        setStage('company')
      } else {
        const persisted = readPersistedPaidCheckout()
        if (persisted) {
          setPaidCheckout(persisted)
          setSelectedPlan(persisted.planCode)
          setStage('company')
        }
      }
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setIsLoading(false)
    }
  }, [repo, onCompleted])

  useEffect(() => {
    void load()
  }, [load])

  const plan: Plan | undefined = status?.plans.find((candidate) => candidate.code === selectedPlan)

  const handlePaid = useCallback((checkout: Checkout) => {
    writePersistedPaidCheckout(checkout)
    setPaidCheckout(checkout)
    setError(null)
    setStage('company')
  }, [])

  const simulateDemoPayment = async () => {
    if (!plan) return
    setIsBusy(true)
    setError(null)
    try {
      const checkout = await repo.startCheckout(plan.code)
      handlePaid(await repo.captureCheckout(checkout.id))
    } catch (paymentError) {
      setError(errorMessage(paymentError))
    } finally {
      setIsBusy(false)
    }
  }

  const submitCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!paidCheckout) return
    const trimmed: CompanyRegistration = {
      companyName: company.companyName.trim(),
      taxId: company.taxId.trim(),
      contactName: company.contactName.trim(),
      contactEmail: company.contactEmail.trim(),
      contactPhone: company.contactPhone.trim(),
      address: company.address.trim(),
      province: company.province.trim(),
      city: company.city.trim(),
      country: company.country.trim(),
      acceptedTerms: company.acceptedTerms,
    }
    const errors = validateCompany(trimmed)
    setCompanyErrors(errors)
    if (Object.keys(errors).length > 0) return
    setIsBusy(true)
    setError(null)
    try {
      await repo.registerCompany(paidCheckout.id, trimmed)
      writePersistedPaidCheckout(null)
      setStage('done')
      await onCompleted()
    } catch (registerError) {
      if (registerError instanceof BillingApiError) {
        if (registerError.code === 'DUPLICATE_TAX_ID') {
          setCompanyErrors((current) => ({ ...current, taxId: registerError.message }))
        } else if (registerError.code === 'DUPLICATE_COMPANY_NAME') {
          setCompanyErrors((current) => ({ ...current, companyName: registerError.message }))
        }
      }
      setError(errorMessage(registerError))
    } finally {
      setIsBusy(false)
    }
  }

  const updateCompany = (field: keyof CompanyRegistration, value: string | boolean) => {
    setCompany((current) => {
      if (field === 'province') {
        return { ...current, province: String(value), city: '' }
      }
      return { ...current, [field]: value }
    })
    setCompanyErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(field === 'province' ? { city: undefined } : {}),
    }))
  }

  const cityOptions = getCityOptionsForProvince(company.province)

  const currentIndex = stage === 'done' ? STEPS.length : STEPS.findIndex((step) => step.key === stage)

  return (
    <div className="onboarding-screen">
      <header className="onboarding-header">
        <div className="onboarding-header__brand">
          <span className="onboarding-header__logo" aria-hidden="true">N</span>
          <span>Configura tu cuenta</span>
        </div>
        <div className="onboarding-header__user">
          {userEmail && <span className="onboarding-header__email">{userEmail}</span>}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              writePersistedPaidCheckout(null)
              void onSignOut()
            }}
            disabled={isBusy}
          >
            Cerrar sesión
          </Button>
        </div>
      </header>

      <main className="onboarding-main">
        <ol className="onboarding-steps" aria-label="Pasos del registro">
          {STEPS.map((step, index) => (
            <li
              key={step.key}
              className={`onboarding-steps__item${index === currentIndex ? ' is-current' : ''}${index < currentIndex ? ' is-done' : ''}`}
              aria-current={index === currentIndex ? 'step' : undefined}
            >
              <span className="onboarding-steps__number">{index < currentIndex ? '✓' : index + 1}</span>
              {step.label}
            </li>
          ))}
        </ol>

        {error && (
          <div className="onboarding-alert">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        {isLoading ? (
          <div className="onboarding-loading"><Spinner /></div>
        ) : !status ? (
          <div className="onboarding-center">
            <Button onClick={() => void load()}>Reintentar</Button>
          </div>
        ) : stage === 'plan' && !paidCheckout ? (
          <section aria-labelledby="onboarding-plan-title" className="plans-showcase">
            <div className="christmas-banner" role="note" aria-label="Promoción navideña">
              <span className="christmas-banner__icon" aria-hidden="true">🎄</span>
              <span>
                <strong>Especial de Navidad:</strong> {CHRISTMAS_DISCOUNT_PCT}% de descuento aplicado en todos los planes empresariales.
              </span>
              <span className="christmas-banner__flakes" aria-hidden="true">❄ ✦ ❄</span>
            </div>
            <h1 id="onboarding-plan-title" className="onboarding-title">Elige el plan para tu empresa</h1>
            <p className="onboarding-subtitle">
              Impulsa tu negocio con ERP + CRM multitenant en la nube. Puedes escalar de plan cuando quieras.
            </p>
            <div className="plan-grid" role="radiogroup" aria-label="Planes disponibles">
              {status.plans.map((candidate, index) => {
                const isSelected = candidate.code === selectedPlan
                const originalPrice = Number((candidate.priceUsd / (1 - CHRISTMAS_DISCOUNT_PCT / 100)).toFixed(2))
                const savings = Number((originalPrice - candidate.priceUsd).toFixed(2))
                return (
                  <button
                    type="button"
                    key={candidate.code}
                    role="radio"
                    aria-checked={isSelected}
                    aria-labelledby={`plan-${candidate.code}-name`}
                    aria-describedby={`plan-${candidate.code}-details`}
                    className={`plan-card plan-card--festive${isSelected ? ' is-selected' : ''}${index === 1 ? ' is-featured' : ''}`}
                    onClick={() => setSelectedPlan(candidate.code)}
                  >
                    {index === 1 && <span className="plan-card__badge">⭐ Recomendado · 🎄 Más popular</span>}
                    <div className="plan-card__top-row">
                      <span className="plan-card__promo">🎁 -{CHRISTMAS_DISCOUNT_PCT}% Navidad</span>
                      <span className="plan-card__savings">Ahorras {formatUsd(savings)}</span>
                    </div>
                    <span className="plan-card__name" id={`plan-${candidate.code}-name`}>{candidate.name}</span>
                    <span className="plan-card__details" id={`plan-${candidate.code}-details`}>
                      <span className="plan-card__price-group">
                        <span className="plan-card__original-price">{formatUsd(originalPrice)}</span>
                        <span className="plan-card__price">
                          {formatUsd(candidate.priceUsd)}
                          <small>/{candidate.billingPeriodMonths === 1 ? 'mes' : `${candidate.billingPeriodMonths} meses`}</small>
                        </span>
                      </span>
                      <span className="plan-card__description">{candidate.description}</span>
                      <ul className="plan-card__features">
                        {candidate.modules.map((module) => (
                          <li key={module}>{MODULE_LABELS[module] ?? module}</li>
                        ))}
                        {index >= 1 && (
                          <li className="plan-card__feature--highlight">
                            Guía interactiva automatizada por módulo (conceptos + ejemplos)
                          </li>
                        )}
                        <li>Hasta {candidate.maxUsers} {candidate.maxUsers === 1 ? 'usuario' : 'usuarios'}</li>
                      </ul>
                      <span className={`plan-card__cta${isSelected ? ' is-selected' : ''}`}>
                        {isSelected ? '✓ Plan seleccionado' : 'Elegir este plan'}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="plans-trust-strip" aria-label="Garantías de la plataforma">
              <span>🔒 Pago seguro con PayPal</span>
              <span>⚡ Activación inmediata</span>
              <span>🛡️ Aislamiento multitenant RLS</span>
            </div>
            <div className="onboarding-actions">
              <Button size="lg" disabled={!selectedPlan} onClick={() => setStage('payment')}>
                Continuar al pago
              </Button>
            </div>
          </section>
        ) : stage === 'payment' && plan && !paidCheckout ? (
          <section aria-labelledby="onboarding-payment-title" className="onboarding-panel">
            <h1 id="onboarding-payment-title" className="onboarding-title">Pago del plan {plan.name}</h1>
            <dl className="payment-summary">
              <div><dt>Plan</dt><dd>{plan.name}</dd></div>
              <div><dt>Periodo</dt><dd>{plan.billingPeriodMonths === 1 ? 'Mensual' : `${plan.billingPeriodMonths} meses`}</dd></div>
              <div className="payment-summary__total"><dt>Total a pagar</dt><dd>{formatUsd(plan.priceUsd)} USD</dd></div>
            </dl>

            {status.payment.configured && status.payment.clientId ? (
              <PayPalCheckout
                key={plan.code}
                clientId={status.payment.clientId}
                currency={status.payment.currency}
                planCode={plan.code}
                repository={repo}
                loadPayPal={loadPayPal}
                onPaid={handlePaid}
                onError={setError}
              />
            ) : isDemoMode ? (
              <div className="payment-demo">
                <Alert variant="info" title="Modo demostración">
                  PayPal no está configurado en este entorno. Puedes simular un pago aprobado.
                </Alert>
                <Button onClick={() => void simulateDemoPayment()} isLoading={isBusy}>
                  Simular pago aprobado
                </Button>
              </div>
            ) : (
              <Alert variant="warning" title="Pasarela no disponible">
                La pasarela de pagos todavía no está configurada. Contacta al administrador del sistema.
              </Alert>
            )}

            <div className="onboarding-actions onboarding-actions--start">
              <Button variant="secondary" onClick={() => setStage('plan')} disabled={isBusy}>
                Cambiar de plan
              </Button>
            </div>
          </section>
        ) : stage === 'company' ? (
          <section aria-labelledby="onboarding-company-title" className="onboarding-panel">
            <Alert variant="success" title="Pago confirmado">
              Tu plan {plan?.name ?? paidCheckout?.planCode} está pagado. Completa los datos de tu empresa para terminar.
            </Alert>
            <h1 id="onboarding-company-title" className="onboarding-title onboarding-title--spaced">Datos de tu empresa</h1>
            <form className="company-form" onSubmit={(event) => void submitCompany(event)} noValidate>
              <Input id="companyName" label="Nombre de la empresa" value={company.companyName} maxLength={160}
                error={companyErrors.companyName} onChange={(e) => updateCompany('companyName', e.target.value)} required />
              <Input id="taxId" label="RUC (13 dígitos)" value={company.taxId} maxLength={13} inputMode="numeric"
                placeholder="1790012345001" error={companyErrors.taxId}
                onChange={(e) => updateCompany('taxId', e.target.value.replace(/\D/g, '').slice(0, 13))} required />
              <Input id="contactName" label="Nombre del responsable" value={company.contactName} maxLength={120}
                error={companyErrors.contactName} onChange={(e) => updateCompany('contactName', e.target.value)} required />
              <Input id="contactEmail" type="email" label="Correo de contacto" value={company.contactEmail} maxLength={254}
                error={companyErrors.contactEmail} onChange={(e) => updateCompany('contactEmail', e.target.value)} required />
              <Input id="contactPhone" type="tel" label="Teléfono (máx. 10 dígitos)" value={company.contactPhone}
                maxLength={10} inputMode="numeric" placeholder="0991234567" error={companyErrors.contactPhone}
                onChange={(e) => updateCompany('contactPhone', e.target.value.replace(/\D/g, '').slice(0, 10))} required />
              <Select id="country" label="País" value={company.country} options={COUNTRY_OPTIONS}
                onChange={(e) => updateCompany('country', e.target.value)} />
              <Select id="province" label="Provincia" value={company.province} options={ECUADOR_PROVINCE_OPTIONS}
                error={companyErrors.province} onChange={(e) => updateCompany('province', e.target.value)} required />
              <Select id="city" label="Ciudad" value={company.city} options={cityOptions}
                disabled={!company.province} error={companyErrors.city}
                onChange={(e) => updateCompany('city', e.target.value)} required />
              <Input id="address" label="Dirección" value={company.address} maxLength={250} className="company-form__wide"
                error={companyErrors.address} onChange={(e) => updateCompany('address', e.target.value)} required />

              <div className="terms-box company-form__wide">
                <p className="terms-box__title">Términos y Condiciones de uso — Nexo ERP</p>
                <div className="terms-box__content" tabIndex={0} aria-label="Texto de Términos y Condiciones">
                  <p><strong>1. Objeto del servicio:</strong> Nexo ERP proporciona una plataforma empresarial en la nube (CRM, Inventario, POS, Contabilidad, Proyectos y Marketing) según el plan contratado.</p>
                  <p><strong>2. Veracidad de datos y unicidad:</strong> El titular declara que la razón social y el RUC ingresados son verídicos y pertenecen a una única organización activa dentro de la plataforma.</p>
                  <p><strong>3. Privacidad y aislamiento multitenant:</strong> Los datos comerciales, contables y de clientes se almacenan de forma aislada por organización mediante controles de acceso y Row Level Security (RLS).</p>
                  <p><strong>4. Facturación y vigencia:</strong> El acceso a los módulos depende del plan activo contratado y verificado mediante la pasarela de pago autorizada.</p>
                  <p><strong>5. Uso responsable:</strong> El administrador de la empresa es responsable de los permisos asignados a sus usuarios y del cumplimiento tributario local aplicable.</p>
                </div>
                <label className="terms-checkbox" htmlFor="acceptedTerms">
                  <input
                    id="acceptedTerms"
                    type="checkbox"
                    checked={company.acceptedTerms}
                    onChange={(e) => updateCompany('acceptedTerms', e.target.checked)}
                  />
                  <span>He leído y acepto los Términos y Condiciones de uso de Nexo ERP.</span>
                </label>
                {companyErrors.acceptedTerms && (
                  <p className="terms-checkbox__error" role="alert">{companyErrors.acceptedTerms}</p>
                )}
              </div>

              <div className="onboarding-actions company-form__wide">
                <Button type="submit" size="lg" isLoading={isBusy}>Crear mi empresa</Button>
              </div>
            </form>
          </section>
        ) : (
          <div className="onboarding-loading" role="status">
            <Spinner />
            <p>Preparando tu empresa…</p>
          </div>
        )}
      </main>
    </div>
  )
}

interface PayPalCheckoutProps {
  clientId: string
  currency: string
  planCode: string
  repository: BillingRepository
  loadPayPal: (clientId: string, currency: string) => Promise<PayPalNamespace>
  onPaid: (checkout: Checkout) => void
  onError: (message: string | null) => void
}

// SOLID: SRP — RENDERIZA LOS BOTONES OFICIALES DE PAYPAL; LA ORDEN SE CREA Y SE CAPTURA SIEMPRE EN EL BACKEND.
function PayPalCheckout({ clientId, currency, planCode, repository, loadPayPal, onPaid, onError }: PayPalCheckoutProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const checkoutRef = useRef<Checkout | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'processing' | 'failed'>('loading')

  useEffect(() => {
    let cancelled = false
    const container = containerRef.current
    loadPayPal(clientId, currency)
      .then(async (paypal) => {
        if (cancelled || !container) return
        container.innerHTML = ''
        await paypal.Buttons({
          style: { layout: 'vertical', shape: 'rect', label: 'pay' },
          createOrder: async () => {
            onError(null)
            const checkout = await repository.startCheckout(planCode)
            checkoutRef.current = checkout
            if (!checkout.providerOrderId) {
              throw new Error('Orden sin identificador')
            }
            return checkout.providerOrderId
          },
          onApprove: async () => {
            const checkout = checkoutRef.current
            if (!checkout) return
            setState('processing')
            try {
              onPaid(await repository.captureCheckout(checkout.id))
            } catch (captureError) {
              setState('ready')
              onError(errorMessage(captureError))
            }
          },
          onCancel: () => onError('Cancelaste el pago. Puedes intentarlo nuevamente cuando quieras.'),
          onError: (paypalError) => {
            onError(paypalError instanceof BillingApiError
              ? paypalError.message
              : 'PayPal no pudo procesar el pago. Intenta nuevamente.')
          },
        }).render(container)
        if (!cancelled) setState('ready')
      })
      .catch(() => {
        if (!cancelled) {
          setState('failed')
          onError('No se pudo cargar PayPal. Revisa tu conexión e intenta nuevamente.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [clientId, currency, planCode, repository, loadPayPal, onPaid, onError])

  return (
    <div className="paypal-checkout">
      {state === 'loading' && <Spinner />}
      {state === 'processing' && (
        <p role="status" className="paypal-checkout__status">Confirmando tu pago con PayPal…</p>
      )}
      <div ref={containerRef} className="paypal-checkout__buttons" data-testid="paypal-buttons" hidden={state === 'processing'} />
    </div>
  )
}
