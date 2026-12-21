// SOLID: SRP — REPOSITORIO EN MEMORIA QUE SIMULA PLANES, PAGO APROBADO Y ALTA DE EMPRESA PARA PRUEBAS Y DEMOS.

import type {
  Checkout,
  CompanyRegistration,
  OnboardingStatus,
  Plan,
  RegistrationResult,
} from '../types/billing'
import { BillingApiError, type BillingRepository } from './billingRepository'

export const MOCK_PLANS: Plan[] = [
  {
    code: 'BASICO',
    name: 'Básico',
    description: 'Clientes, inventario, ventas y contabilidad para empezar a operar.',
    priceUsd: 19,
    currency: 'USD',
    billingPeriodMonths: 1,
    maxUsers: 1,
    modules: ['CRM', 'INVENTORY', 'POS', 'ACCOUNTING'],
  },
  {
    code: 'PROFESIONAL',
    name: 'Profesional',
    description: 'Todo lo del Básico más proyectos y tareas, y gestión de usuarios.',
    priceUsd: 39,
    currency: 'USD',
    billingPeriodMonths: 1,
    maxUsers: 5,
    modules: ['CRM', 'INVENTORY', 'POS', 'ACCOUNTING', 'PROJECTS', 'USERS'],
  },
  {
    code: 'EMPRESARIAL',
    name: 'Empresarial',
    description: 'Todo lo del Profesional más campañas de marketing por correo.',
    priceUsd: 69,
    currency: 'USD',
    billingPeriodMonths: 1,
    maxUsers: 25,
    modules: ['CRM', 'INVENTORY', 'POS', 'ACCOUNTING', 'PROJECTS', 'MARKETING', 'USERS'],
  },
]

export class BillingMockRepository implements BillingRepository {
  private checkout: Checkout | null = null
  private registered = false

  async getStatus(): Promise<OnboardingStatus> {
    return {
      step: this.registered ? 'COMPLETED' : this.checkout?.status === 'PAID' ? 'COMPANY_DETAILS' : 'SELECT_PLAN',
      plans: MOCK_PLANS,
      checkout: this.checkout?.status === 'PAID' ? this.checkout : null,
      payment: { provider: 'PAYPAL', configured: false, clientId: null, environment: 'sandbox', currency: 'USD' },
    }
  }

  async startCheckout(planCode: string): Promise<Checkout> {
    const plan = MOCK_PLANS.find((candidate) => candidate.code === planCode)
    if (!plan) {
      throw new BillingApiError('El plan seleccionado no existe.', 'PLAN_NOT_FOUND', 404)
    }
    this.checkout = {
      id: `chk-${Date.now()}`,
      planCode: plan.code,
      amount: plan.priceUsd,
      currency: 'USD',
      status: 'CREATED',
      providerOrderId: 'MOCK-ORDER',
    }
    return this.checkout
  }

  async captureCheckout(checkoutId: string): Promise<Checkout> {
    if (!this.checkout || this.checkout.id !== checkoutId) {
      throw new BillingApiError('No se encontró el pago.', 'CHECKOUT_NOT_FOUND', 404)
    }
    this.checkout = { ...this.checkout, status: 'PAID' }
    return this.checkout
  }

  async registerCompany(checkoutId: string, _company: CompanyRegistration): Promise<RegistrationResult> {
    if (!this.checkout || this.checkout.id !== checkoutId || this.checkout.status !== 'PAID') {
      throw new BillingApiError('Primero debes completar el pago del plan.', 'PAYMENT_REQUIRED', 402)
    }
    this.registered = true
    this.checkout = { ...this.checkout, status: 'COMPLETED' }
    return { tenantId: 'tnt-mock-nuevo', planCode: this.checkout.planCode }
  }
}
