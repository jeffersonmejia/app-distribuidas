// SOLID: SRP — MÓDULO ADMINISTRATIVO PARA APROBAR O DESAPROBAR SOLICITUDES DE CUENTAS.

import { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { Card, Button, Badge, MetricCard } from '../../../components/ui'
import { Alert, EmptyState, Spinner } from '../../../components/feedback'
import {
  approveOnboardingRequest,
  fetchAdminOnboardingRequests,
  rejectOnboardingRequest,
} from '../services/onboardingApi'
import type { OnboardingRequestView } from '../types/onboarding'

export function AdminApprovalsPage() {
  const [requests, setRequests] = useState<OnboardingRequestView[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRequests(await fetchAdminOnboardingRequests())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las solicitudes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleApprove(item: OnboardingRequestView) {
    setBusyId(item.id)
    setError(null)
    setFeedback(null)
    try {
      await approveOnboardingRequest(item.id, 'Aprobada por administrador')
      setFeedback(`Cuenta aprobada y tenant aprovisionado para ${item.organizationName}.`)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo aprobar la solicitud.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleReject(item: OnboardingRequestView) {
    setBusyId(item.id)
    setError(null)
    setFeedback(null)
    try {
      await rejectOnboardingRequest(item.id, 'Desaprobada en revisión administrativa')
      setFeedback(`Solicitud de ${item.organizationName} marcada como desaprobada.`)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo desaprobar la solicitud.')
    } finally {
      setBusyId(null)
    }
  }

  const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL').length
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        title="Administración de cuentas"
        description="Aprueba o desaprueba solicitudes de nuevas organizaciones con pago verificado en PayPal Sandbox."
      />

      <section
        aria-label="Métricas de solicitudes"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}
      >
        <MetricCard title="Pendientes de revisión" value={String(pendingCount)} />
        <MetricCard title="Cuentas aprobadas" value={String(approvedCount)} />
        <MetricCard title="Solicitudes desaprobadas" value={String(rejectedCount)} />
      </section>

      {feedback ? (
        <Alert variant="success" title="Acción completada">
          {feedback}
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="error" title="Error en administración">
          {error}
        </Alert>
      ) : null}

      <Card>
        {loading ? (
          <Spinner size="md" label="Cargando solicitudes de registro..." />
        ) : requests.length === 0 ? (
          <EmptyState
            title="Sin solicitudes registradas"
            description="Cuando un usuario nuevo complete su registro y pago en PayPal Sandbox aparecerá aquí para aprobación."
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle, #e2e8f0)', textAlign: 'left' }}>
                  <th style={{ padding: '0.75rem' }}>Organización / RUC</th>
                  <th style={{ padding: '0.75rem' }}>Solicitante</th>
                  <th style={{ padding: '0.75rem' }}>Plan / Factura</th>
                  <th style={{ padding: '0.75rem' }}>PayPal Sandbox</th>
                  <th style={{ padding: '0.75rem' }}>Estado</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle, #f1f5f9)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <strong>{item.organizationName}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        RUC {item.ruc} · {item.city}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem' }}>{item.applicantEmail}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <strong>{item.planName}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        ${item.totalAmount} USD · {item.invoiceNumber}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <code>{item.paypalOrderId}</code>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Saldo restante: ${item.sandboxBalanceAfter}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <Badge
                        variant={
                          item.status === 'APPROVED'
                            ? 'success'
                            : item.status === 'REJECTED'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {item.status === 'APPROVED'
                          ? 'Aprobada'
                          : item.status === 'REJECTED'
                            ? 'Desaprobada'
                            : 'Pendiente'}
                      </Badge>
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      {item.status === 'PENDING_APPROVAL' ? (
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => void handleApprove(item)}
                          >
                            Aprobar
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => void handleReject(item)}
                          >
                            Desaprobar
                          </Button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {item.provisionedTenantId ? `Tenant ${item.provisionedTenantId.slice(0, 8)}` : 'Revisada'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
