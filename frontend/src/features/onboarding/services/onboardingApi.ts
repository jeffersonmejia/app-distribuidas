// SOLID: SRP — ADAPTADOR HTTP PARA ONBOARDING, PAYPAL SANDBOX Y APROBACIONES ADMIN.

import { apiFetch } from '../../../lib/http'
import type {
  AdminMembershipPage,
  AdminMembershipView,
  MyOnboardingView,
  OnboardingPlanView,
  OnboardingRequestView,
  SubmitOnboardingInput,
} from '../types/onboarding'

async function parseOrThrow<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (!response.ok) {
    let message = fallbackMessage
    try {
      const data = (await response.json()) as { message?: string }
      if (data.message) message = data.message
    } catch {
      // cuerpo vacío
    }
    throw new Error(message)
  }
  return (await response.json()) as T
}

export async function fetchOnboardingPlans(): Promise<OnboardingPlanView[]> {
  const res = await apiFetch('/api/v1/onboarding/plans', { includeTenant: false })
  return parseOrThrow<OnboardingPlanView[]>(res, 'No se pudieron cargar los planes disponibles.')
}

export async function fetchMyOnboardingStatus(): Promise<MyOnboardingView> {
  const res = await apiFetch('/api/v1/onboarding/me', { includeTenant: false })
  return parseOrThrow<MyOnboardingView>(res, 'No se pudo consultar el estado de tu registro.')
}

export async function submitOnboardingRegistration(
  input: SubmitOnboardingInput,
): Promise<OnboardingRequestView> {
  const res = await apiFetch('/api/v1/onboarding/register', {
    method: 'POST',
    includeTenant: false,
    body: JSON.stringify(input),
  })
  return parseOrThrow<OnboardingRequestView>(res, 'No se pudo completar el registro y pago en PayPal Sandbox.')
}

export async function fetchAdminOnboardingRequests(): Promise<OnboardingRequestView[]> {
  const res = await apiFetch('/api/v1/admin/onboarding/requests')
  return parseOrThrow<OnboardingRequestView[]>(res, 'No se pudieron cargar las solicitudes de registro.')
}

export async function approveOnboardingRequest(id: string, notes?: string): Promise<OnboardingRequestView> {
  const res = await apiFetch(`/api/v1/admin/onboarding/requests/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    body: JSON.stringify({ notes: notes ?? '' }),
  })
  return parseOrThrow<OnboardingRequestView>(res, 'No se pudo aprobar la solicitud.')
}

export async function rejectOnboardingRequest(id: string, notes?: string): Promise<OnboardingRequestView> {
  const res = await apiFetch(`/api/v1/admin/onboarding/requests/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ notes: notes ?? '' }),
  })
  return parseOrThrow<OnboardingRequestView>(res, 'No se pudo desaprobar la solicitud.')
}

export async function fetchAdminMemberships(page = 0, search = ''): Promise<AdminMembershipPage> {
  const params = new URLSearchParams({ page: String(page), size: '5' })
  if (search.trim()) params.set('search', search.trim())
  const res = await apiFetch(`/api/v1/admin/memberships?${params.toString()}`)
  return parseOrThrow<AdminMembershipPage>(res, 'No se pudo cargar el directorio de usuarios y permisos.')
}

export async function updateAdminMembershipStatus(
  membershipId: string,
  status: 'ACTIVE' | 'REVOKED',
): Promise<AdminMembershipView> {
  const res = await apiFetch(`/api/v1/admin/memberships/${encodeURIComponent(membershipId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
  return parseOrThrow<AdminMembershipView>(res, 'No se pudo actualizar el estado del usuario.')
}

export async function updateAdminMembershipPermissions(
  membershipId: string,
  permissions: string[],
): Promise<AdminMembershipView> {
  const res = await apiFetch(`/api/v1/admin/memberships/${encodeURIComponent(membershipId)}/permissions`, {
    method: 'PUT',
    body: JSON.stringify({ permissions }),
  })
  return parseOrThrow<AdminMembershipView>(res, 'No se pudieron actualizar los permisos del usuario.')
}

export async function createAdminMembership(input: {
  actorId: string
  tenantId?: string
  permissions: string[]
}): Promise<AdminMembershipView> {
  const res = await apiFetch('/api/v1/admin/memberships', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return parseOrThrow<AdminMembershipView>(res, 'No se pudo crear la membresía del usuario.')
}

export async function deleteAdminMembership(membershipId: string): Promise<void> {
  const res = await apiFetch(`/api/v1/admin/memberships/${encodeURIComponent(membershipId)}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    await parseOrThrow(res, 'No se pudo eliminar la membresía del usuario.')
  }
}
