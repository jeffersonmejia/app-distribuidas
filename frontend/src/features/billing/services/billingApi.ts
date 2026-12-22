// SOLID: SRP — IMPLEMENTA EL REGISTRO CON PLAN Y PAGO CONTRA /api/v1/billing (SIN X-Tenant-ID: EL ACTOR AÚN NO TIENE EMPRESA).

import { apiFetch } from '../../../lib/http'
import type { Checkout, CompanyRegistration, OnboardingStatus, RegistrationResult } from '../types/billing'
import { BillingApiError, type BillingRepository } from './billingRepository'

const BASE = '/api/v1/billing'

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await apiFetch(`${BASE}${path}`, { ...init, includeTenant: false })
  } catch {
    throw new BillingApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 'NETWORK_ERROR', 0)
  }
  if (!response.ok) {
    let code = 'UNKNOWN'
    let message = 'No se pudo completar la operación. Intenta nuevamente.'
    try {
      const body = (await response.json()) as { code?: string; message?: string }
      code = body.code ?? code
      message = body.message ?? message
    } catch {
      // Respuesta sin cuerpo JSON: se conserva el mensaje genérico.
    }
    if (response.status === 401) {
      message = 'Tu sesión expiró. Vuelve a iniciar sesión.'
    }
    throw new BillingApiError(message, code, response.status)
  }
  return (await response.json()) as T
}

export class BillingApiRepository implements BillingRepository {
  getStatus(): Promise<OnboardingStatus> {
    return request<OnboardingStatus>('/onboarding', { method: 'GET' })
  }

  startCheckout(planCode: string): Promise<Checkout> {
    return request<Checkout>('/checkouts', { method: 'POST', body: JSON.stringify({ planCode }) })
  }

  captureCheckout(checkoutId: string): Promise<Checkout> {
    return request<Checkout>(`/checkouts/${encodeURIComponent(checkoutId)}/capture`, { method: 'POST' })
  }

  registerCompany(checkoutId: string, company: CompanyRegistration): Promise<RegistrationResult> {
    return request<RegistrationResult>(`/checkouts/${encodeURIComponent(checkoutId)}/registration`, {
      method: 'POST',
      body: JSON.stringify(company),
    })
  }
}
