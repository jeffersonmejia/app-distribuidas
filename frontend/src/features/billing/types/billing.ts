// SOLID: ISP — DEFINE LOS MODELOS DEL REGISTRO OBLIGATORIO CON PLAN, PAGO Y DATOS DE EMPRESA.

export type PlanModule = 'CRM' | 'INVENTORY' | 'POS' | 'ACCOUNTING' | 'PROJECTS' | 'MARKETING' | 'USERS'

export interface Plan {
  code: string
  name: string
  description: string
  priceUsd: number
  currency: string
  billingPeriodMonths: number
  maxUsers: number
  modules: PlanModule[]
}

export type CheckoutStatus = 'CREATED' | 'PAID' | 'COMPLETED' | 'CANCELLED'

export interface Checkout {
  id: string
  planCode: string
  amount: number
  currency: string
  status: CheckoutStatus
  providerOrderId: string | null
}

export interface PaymentConfig {
  provider: 'PAYPAL'
  configured: boolean
  clientId: string | null
  environment: 'sandbox' | 'live'
  currency: string
}

export type OnboardingStep = 'SELECT_PLAN' | 'COMPANY_DETAILS' | 'COMPLETED'

export interface OnboardingStatus {
  step: OnboardingStep
  plans: Plan[]
  checkout: Checkout | null
  payment: PaymentConfig
}

export interface CompanyRegistration {
  companyName: string
  taxId: string
  contactName: string
  contactEmail: string
  contactPhone: string
  address: string
  province: string
  city: string
  country: string
  acceptedTerms: boolean
}

export interface RegistrationResult {
  tenantId: string
  planCode: string
}
