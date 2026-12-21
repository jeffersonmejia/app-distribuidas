// SOLID: ISP — DEFINE EL CONTRATO DEL REGISTRO CON PLAN Y PAGO, INDEPENDIENTE DE LA FUENTE DE DATOS.

import type { Checkout, CompanyRegistration, OnboardingStatus, RegistrationResult } from '../types/billing'

export class BillingApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'BillingApiError'
    this.code = code
    this.status = status
  }
}

export interface BillingRepository {
  getStatus(): Promise<OnboardingStatus>
  startCheckout(planCode: string): Promise<Checkout>
  captureCheckout(checkoutId: string): Promise<Checkout>
  registerCompany(checkoutId: string, company: CompanyRegistration): Promise<RegistrationResult>
}
