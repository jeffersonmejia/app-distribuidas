// SOLID: ISP — DEFINE LOS CONTRATOS DE ONBOARDING, PLANES PAYPAL SANDBOX Y APROBACIÓN ADMIN.

export type OnboardingPlanCode = 'EMPRENDEDOR' | 'PYME' | 'EMPRESARIAL'
export type OnboardingStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'

export interface OnboardingPlanView {
  code: OnboardingPlanCode
  name: string
  description: string
  subtotal: string
  taxAmount: string
  total: string
  recommended: boolean
  features: string[]
}

export interface OnboardingRequestView {
  id: string
  actorId: string
  applicantEmail: string
  organizationName: string
  legalName: string
  ruc: string
  phone: string
  city: string
  address: string
  planCode: OnboardingPlanCode
  planName: string
  subtotalAmount: string
  taxAmount: string
  totalAmount: string
  sandboxBalanceBefore: string
  sandboxBalanceAfter: string
  paypalOrderId: string
  paypalPayerEmail: string
  invoiceNumber: string
  status: OnboardingStatus
  provisionedTenantId: string | null
  reviewedAt: string | null
  reviewNotes: string | null
  createdAt: string
}

export interface MyOnboardingView {
  simulatedLimit: string
  currentBalance: string
  paypalPayerEmail: string
  latestRequest: OnboardingRequestView | null
}

export interface SubmitOnboardingInput {
  applicantEmail: string
  organizationName: string
  legalName: string
  ruc: string
  phone: string
  city: string
  address: string
  planCode: OnboardingPlanCode
}

export interface AdminMembershipView {
  membershipId: string
  tenantId: string
  actorId: string
  organizationName: string
  actorEmail: string
  status: 'ACTIVE' | 'REVOKED'
  permissions: string[]
  createdAt: string
}

export interface AdminMembershipPage {
  items: AdminMembershipView[]
  page: number
  size: number
  total: number
  hasNext: boolean
}
