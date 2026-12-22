// SOLID: SRP — FORMULARIO DE DATOS DE LA ORGANIZACIÓN Y VISTA PREVIA DE LOGOTIPO EN CONFIGURACIÓN.

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Button } from '../../../../components/ui/Button'
import { Alert, ConfirmDialog } from '../../../../components/feedback'
import { SettingsApiError } from '../../services'
import type { OrganizationSettings, OrganizationSettingsInput } from '../../types'
import './OrganizationTab.css'

const MAX_LOGO_BYTES = 2 * 1024 * 1024
const ALLOWED_LOGO_TYPES = new Set(['image/png', 'image/svg+xml', 'image/jpeg', 'image/webp'])
const LOGO_STORAGE_PREFIX = 'erp.org.logo.'

function readPersistedLogo(orgCode: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(`${LOGO_STORAGE_PREFIX}${orgCode}`)
    return raw && raw.startsWith('data:image/') ? raw : null
  } catch {
    return null
  }
}

function writePersistedLogo(orgCode: string, dataUrl: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const key = `${LOGO_STORAGE_PREFIX}${orgCode}`
    if (!dataUrl) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, dataUrl)
    }
  } catch {
    // Ignorar límites de almacenamiento
  }
}

interface FormState {
  legalName: string
  ruc: string
  phone: string
  fiscalAddress: string
  taxEmail: string
}

type FieldErrors = Partial<Record<keyof FormState, string>>

function toFormState(settings: OrganizationSettings): FormState {
  return {
    legalName: settings.legalName,
    ruc: settings.ruc,
    phone: settings.phone,
    fiscalAddress: settings.fiscalAddress,
    taxEmail: settings.taxEmail,
  }
}

function validateForm(form: FormState): FieldErrors {
  const errors: FieldErrors = {}
  const legalName = form.legalName.trim()
  const ruc = form.ruc.trim()
  const phone = form.phone.trim()
  const fiscalAddress = form.fiscalAddress.trim()
  const taxEmail = form.taxEmail.trim()

  if (!legalName || legalName.length < 2) {
    errors.legalName = 'Ingresa la razón social (mínimo 2 caracteres).'
  }
  if (!/^\d{13}$/.test(ruc)) {
    errors.ruc = 'El RUC debe tener exactamente 13 dígitos numéricos.'
  }
  const digits = phone.replace(/\D/g, '')
  if (!/^[+\d][\d\s()-]{6,22}$/.test(phone) || digits.length < 7) {
    errors.phone = 'Ingresa un teléfono corporativo válido (al menos 7 dígitos).'
  }
  if (!fiscalAddress) {
    errors.fiscalAddress = 'La dirección fiscal principal es obligatoria.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(taxEmail)) {
    errors.taxEmail = 'Ingresa un correo electrónico tributario válido.'
  }

  return errors
}

function isValidLogoFile(file: File): boolean {
  if (ALLOWED_LOGO_TYPES.has(file.type)) return true
  const lower = file.name.toLowerCase()
  return (
    lower.endsWith('.png') ||
    lower.endsWith('.svg') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp')
  )
}

interface IconFieldProps {
  id: string
  label: string
  required?: boolean
  meta?: ReactNode
  icon: ReactNode
  error?: string
  hint?: string
  fullWidth?: boolean
  children: (controlProps: {
    id: string
    'aria-invalid'?: true
    'aria-describedby'?: string
    className: string
  }) => ReactNode
}

function IconField({
  id,
  label,
  required,
  meta,
  icon,
  error,
  hint,
  fullWidth,
  children,
}: IconFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className={`org-tab__field${fullWidth ? ' org-tab__field--full' : ''}`}>
      <div className="org-tab__label-row">
        <label htmlFor={id} className="org-tab__label">
          {label}
          {required ? (
            <span className="org-tab__required" aria-hidden="true">
              {' '}*
            </span>
          ) : null}
        </label>
        {meta ? <span className="org-tab__label-meta">{meta}</span> : null}
      </div>

      <div className="org-tab__control-wrap">
        <span className="org-tab__control-icon" aria-hidden="true">
          {icon}
        </span>
        {children({
          id,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': describedBy,
          className: `org-tab__input${error ? ' org-tab__input--error' : ''}`,
        })}
      </div>

      {error ? (
        <span id={errorId} className="org-tab__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={hintId} className="org-tab__hint">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

export interface OrganizationTabProps {
  settings: OrganizationSettings
  onSave: (input: OrganizationSettingsInput) => Promise<OrganizationSettings>
}

export function OrganizationTab({ settings, onSave }: OrganizationTabProps) {
  const baseId = useId()
  const [form, setForm] = useState<FormState>(() => toFormState(settings))
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)

  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(() =>
    readPersistedLogo(settings.organizationCode),
  )
  const [logoFileName, setLogoFileName] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)

  const isDirty =
    form.legalName !== settings.legalName ||
    form.ruc !== settings.ruc ||
    form.phone !== settings.phone ||
    form.fiscalAddress !== settings.fiscalAddress ||
    form.taxEmail !== settings.taxEmail

  function handleFieldChange<K extends keyof FormState>(field: K, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSuccessMessage(null)
    setSubmitError(null)
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setLogoError(null)

    if (!isValidLogoFile(file)) {
      setLogoError('Formato no permitido. Selecciona una imagen PNG, JPG, WEBP o SVG.')
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('El archivo supera el tamaño máximo permitido de 2 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null
      if (!result || !result.startsWith('data:image/')) {
        setLogoError('No se pudo leer la imagen seleccionada.')
        return
      }
      writePersistedLogo(settings.organizationCode, result)
      setLogoPreviewUrl(result)
      setLogoFileName(file.name)
      setSuccessMessage('Logotipo actualizado correctamente.')
    }
    reader.onerror = () => {
      setLogoError('No se pudo cargar la vista previa del logotipo.')
    }
    reader.readAsDataURL(file)
  }

  function restoreValues() {
    setForm(toFormState(settings))
    setFieldErrors({})
    setSubmitError(null)
    setSuccessMessage(null)
    setConfirmCancelOpen(false)
    cancelBtnRef.current?.focus()
  }

  function handleCancelClick() {
    if (isDirty) {
      setConfirmCancelOpen(true)
    } else {
      restoreValues()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting || !isDirty) return

    setSuccessMessage(null)
    setSubmitError(null)

    const errors = validateForm(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setIsSubmitting(true)
    try {
      const updated = await onSave({
        legalName: form.legalName.trim(),
        ruc: form.ruc.trim(),
        phone: form.phone.trim(),
        fiscalAddress: form.fiscalAddress.trim(),
        taxEmail: form.taxEmail.trim(),
      })
      setForm(toFormState(updated))
      setSuccessMessage('Los datos de la organización se guardaron correctamente.')
    } catch (err) {
      if (err instanceof SettingsApiError) {
        setSubmitError(err.message)
      } else {
        setSubmitError('No se pudieron guardar los cambios. Intenta nuevamente.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="org-tab" aria-label="Datos de la organización">
      <form className="org-tab__form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="org-tab__card-header">
          <div className="org-tab__card-heading">
            <div className="org-tab__card-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 20h16M6 20V6l6-3 6 3v14M9 9h2m-2 4h2m4-4h2m-2 4h2"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h2 className="org-tab__title">Datos de la organización</h2>
              <p className="org-tab__subtitle">
                Identidad legal y tributaria para facturación electrónica y reportes oficiales.
              </p>
            </div>
          </div>

          <span className="org-tab__env-badge">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3 4 7v5c0 4.6 3.4 8.7 8 9.8 4.6-1.1 8-5.2 8-9.8V7l-8-4Z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Ambiente SRI: Producción</span>
          </span>
        </div>

        {successMessage ? (
          <div role="status" className="org-tab__status-banner">
            {successMessage}
          </div>
        ) : null}

        {submitError ? (
          <Alert variant="error" title="No se pudieron guardar los cambios">
            {submitError}
          </Alert>
        ) : null}

        <div className="org-tab__sections">
          <section className="org-tab__section" aria-labelledby={`${baseId}-identity-title`}>
            <h3 id={`${baseId}-identity-title`} className="org-tab__section-title">
              Identidad
            </h3>

            <div className="org-tab__logo-panel">
              <div className="org-tab__logo-info">
                <div className="org-tab__logo-box">
                  {logoPreviewUrl ? (
                    <img
                      src={logoPreviewUrl}
                      alt="Vista previa del logotipo corporativo"
                      className="org-tab__logo-img"
                    />
                  ) : (
                    <div className="org-tab__logo-placeholder" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M12 12V5M12 12l6.6-2.4M12 12l4.2 5.8M12 12l-4.2 5.8M12 12 5.4 9.6"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        />
                        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
                        <circle cx="12" cy="4.5" r="1.6" fill="currentColor" />
                        <circle cx="19" cy="9.5" r="1.6" fill="currentColor" />
                        <circle cx="16.5" cy="18.2" r="1.6" fill="currentColor" />
                        <circle cx="7.5" cy="18.2" r="1.6" fill="currentColor" />
                        <circle cx="5" cy="9.5" r="1.6" fill="currentColor" />
                      </svg>
                      <span className="org-tab__logo-caption">{settings.organizationCode}</span>
                    </div>
                  )}
                </div>

                <div className="org-tab__logo-text">
                  <p className="org-tab__logo-line">
                    <span className="org-tab__logo-title">Logotipo corporativo</span>
                    <span className="org-tab__logo-desc">
                      Se mostrará en facturas emitidas, proformas, cotizaciones y portales de clientes.
                    </span>
                  </p>
                  <p className="org-tab__logo-spec">
                    Especificación: PNG, JPG, WEBP o SVG hasta 2 MB (Proporción recomendada 1:1 o 3:1)
                    {logoFileName ? ` · Archivo seleccionado: ${logoFileName}` : ''}
                  </p>
                  {logoError ? (
                    <p className="org-tab__error" role="alert">
                      {logoError}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="org-tab__logo-action">
                <input
                  ref={logoInputRef}
                  id={`${baseId}-logo-input`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
                  className="org-tab__file-input"
                  onChange={handleLogoChange}
                  aria-label="Seleccionar archivo de logotipo PNG, JPG, WEBP o SVG"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => logoInputRef.current?.click()}
                >
                  Cambiar logotipo
                </Button>
              </div>
            </div>

            <div className="org-tab__grid org-tab__grid--identity">
              <IconField
                id={`${baseId}-legalName`}
                label="Nombre / Razón social"
                required
                meta="Persona Jurídica"
                error={fieldErrors.legalName}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.75" />
                    <path d="M8 9h8M8 13h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                }
              >
                {(props) => (
                  <input
                    {...props}
                    type="text"
                    value={form.legalName}
                    onChange={(e) => handleFieldChange('legalName', e.target.value)}
                  />
                )}
              </IconField>

              <IconField
                id={`${baseId}-ruc`}
                label="RUC (Registro Único de Contribuyentes)"
                required
                meta={<span className="org-tab__sri-ok">Válido SRI</span>}
                error={fieldErrors.ruc}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M7 7h10v10H7z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path d="M10 11h4M10 14h2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                }
              >
                {(props) => (
                  <input
                    {...props}
                    type="text"
                    inputMode="numeric"
                    maxLength={13}
                    value={form.ruc}
                    onChange={(e) => handleFieldChange('ruc', e.target.value)}
                  />
                )}
              </IconField>

              <IconField
                id={`${baseId}-currency`}
                label="Moneda predeterminada"
                meta={<span className="org-tab__currency-chip">Oficial Ecuador</span>}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 3v18M16 7.5c0-1.66-1.79-3-4-3s-4 1.34-4 3 1.79 3 4 3 4 1.34 4 3-1.79 3-4 3-4-1.34-4-3"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                  </svg>
                }
              >
                {(props) => (
                  <div className="org-tab__locked-wrap">
                    <input
                      {...props}
                      type="text"
                      value="USD - Dólar estadounidense ($)"
                      readOnly
                      disabled
                      aria-label="Moneda predeterminada: USD - Dólar estadounidense ($)"
                    />
                    <span className="org-tab__lock-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.75" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.75" />
                      </svg>
                    </span>
                  </div>
                )}
              </IconField>
            </div>
          </section>

          <section className="org-tab__section" aria-labelledby={`${baseId}-contact-title`}>
            <h3 id={`${baseId}-contact-title`} className="org-tab__section-title">
              Contacto
            </h3>

            <div className="org-tab__grid org-tab__grid--contact">
              <IconField
                id={`${baseId}-phone`}
                label="Teléfono corporativo"
                required
                error={fieldErrors.phone}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
              >
                {(props) => (
                  <input
                    {...props}
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                  />
                )}
              </IconField>

              <IconField
                id={`${baseId}-taxEmail`}
                label="Correo tributario"
                required
                meta="Para recepción de comprobantes electrónicos"
                error={fieldErrors.taxEmail}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
                    <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                  </svg>
                }
              >
                {(props) => (
                  <input
                    {...props}
                    type="email"
                    value={form.taxEmail}
                    onChange={(e) => handleFieldChange('taxEmail', e.target.value)}
                  />
                )}
              </IconField>

              <IconField
                id={`${baseId}-fiscalAddress`}
                label="Dirección fiscal principal"
                required
                error={fieldErrors.fiscalAddress}
                icon={
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    />
                    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.75" />
                  </svg>
                }
              >
                {(props) => (
                  <input
                    {...props}
                    type="text"
                    value={form.fiscalAddress}
                    onChange={(e) => handleFieldChange('fiscalAddress', e.target.value)}
                  />
                )}
              </IconField>
            </div>
          </section>
        </div>

        <div className="org-tab__actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="btn btn--secondary btn--md"
            disabled={isSubmitting}
            onClick={handleCancelClick}
          >
            Cancelar
          </button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || isSubmitting}
            isLoading={isSubmitting}
          >
            {isSubmitting ? 'Guardando cambios...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>

      {confirmCancelOpen ? (
        <ConfirmDialog
          isOpen
          title="Descartar cambios"
          description="Tienes cambios sin guardar en los datos de la organización. ¿Deseas restaurar los valores anteriores?"
          confirmLabel="Restaurar valores"
          cancelLabel="Seguir editando"
          onConfirm={restoreValues}
          onCancel={() => {
            setConfirmCancelOpen(false)
            cancelBtnRef.current?.focus()
          }}
        />
      ) : null}
    </section>
  )
}
