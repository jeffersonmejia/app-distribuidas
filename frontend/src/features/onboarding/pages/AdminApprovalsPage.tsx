// SOLID: SRP — PANEL DE ADMINISTRACIÓN GLOBAL: USUARIOS, PERMISOS Y APROBACIÓN DE SOLICITUDES.

import { useCallback, useEffect, useId, useState } from 'react'
import { ModuleLayout } from '../../../app/layouts/ModuleLayout'
import { CompactModuleHeader } from '../../../components/navigation/CompactModuleHeader'
import { ModuleTabs } from '../../../components/navigation/ModuleTabs'
import { Pagination } from '../../../components/navigation/Pagination'
import { Card, Button, Badge, MetricCard } from '../../../components/ui'
import { Alert, EmptyState, Spinner } from '../../../components/feedback'
import { resolveRoleLabel } from '../../identity/utils/roleLabel'
import {
  approveOnboardingRequest,
  createAdminMembership,
  deleteAdminMembership,
  fetchAdminMemberships,
  fetchAdminOnboardingRequests,
  rejectOnboardingRequest,
  updateAdminMembershipPermissions,
  updateAdminMembershipStatus,
} from '../services/onboardingApi'
import type { AdminMembershipPage, AdminMembershipView, OnboardingRequestView } from '../types/onboarding'

type AdminTab = 'users' | 'requests'

const ALL_PERMISSIONS: Array<{ code: string; label: string }> = [
  { code: 'tenancy:onboarding:manage', label: 'Admin Global' },
  { code: 'tenancy:tenant:manage', label: 'Gestionar empresa' },
  { code: 'tenancy:membership:manage', label: 'Gestionar usuarios' },
  { code: 'crm:customers:read', label: 'CRM · Ver clientes' },
  { code: 'crm:customers:write', label: 'CRM · Editar clientes' },
  { code: 'inventory:stock:read', label: 'Inventario · Ver stock' },
  { code: 'inventory:stock:write', label: 'Inventario · Editar stock' },
  { code: 'pos:sale:read', label: 'Ventas · Ver ventas' },
  { code: 'pos:sale:create', label: 'Ventas · Crear ventas' },
  { code: 'accounting:entry:read', label: 'Contabilidad · Ver asientos' },
  { code: 'accounting:entry:write', label: 'Contabilidad · Crear asientos' },
  { code: 'projects:projects:read', label: 'Proyectos · Ver' },
  { code: 'projects:projects:write', label: 'Proyectos · Editar' },
  { code: 'marketing:campaigns:read', label: 'Marketing · Ver' },
  { code: 'marketing:campaigns:write', label: 'Marketing · Editar' },
]

export function AdminApprovalsPage() {
  const tabsIdPrefix = useId()
  const [activeTab, setActiveTab] = useState<AdminTab>('users')
  const [requests, setRequests] = useState<OnboardingRequestView[]>([])
  const [membershipsPage, setMembershipsPage] = useState<AdminMembershipPage>({
    items: [],
    page: 0,
    size: 5,
    total: 0,
    hasNext: false,
  })
  const [userPage, setUserPage] = useState(0)
  const [userSearch, setUserSearch] = useState('')
  const [editingMember, setEditingMember] = useState<AdminMembershipView | null>(null)
  const [draftPermissions, setDraftPermissions] = useState<string[]>([])
  const [creatingOpen, setCreatingOpen] = useState(false)
  const [newActorId, setNewActorId] = useState('')
  const [newPermissions, setNewPermissions] = useState<string[]>(['crm:customers:read', 'pos:sale:read'])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [reqs, members] = await Promise.all([
        fetchAdminOnboardingRequests(),
        fetchAdminMemberships(userPage, userSearch),
      ])
      setRequests(reqs)
      setMembershipsPage(members)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los datos administrativos.')
    } finally {
      setLoading(false)
    }
  }, [userPage, userSearch])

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

  async function handleToggleStatus(member: AdminMembershipView) {
    const nextStatus = member.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE'
    setBusyId(member.membershipId)
    setError(null)
    setFeedback(null)
    try {
      await updateAdminMembershipStatus(member.membershipId, nextStatus)
      setFeedback(
        nextStatus === 'ACTIVE'
          ? `Membresía reactivada en ${member.organizationName}.`
          : `Membresía revocada en ${member.organizationName}.`,
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado del usuario.')
    } finally {
      setBusyId(null)
    }
  }

  function openPermissionsEditor(member: AdminMembershipView) {
    setEditingMember(member)
    setDraftPermissions([...member.permissions])
  }

  function toggleDraftPermission(code: string) {
    setDraftPermissions((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    )
  }

  async function handleSavePermissions() {
    if (!editingMember) return
    setBusyId(editingMember.membershipId)
    setError(null)
    setFeedback(null)
    try {
      await updateAdminMembershipPermissions(editingMember.membershipId, draftPermissions)
      setFeedback(`Permisos actualizados (${draftPermissions.length}) para ${editingMember.organizationName}.`)
      setEditingMember(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los permisos.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreateMember() {
    const cleanActor = newActorId.trim()
    if (!/^[0-9a-fA-F-]{36}$/.test(cleanActor)) {
      setError('Ingresa un UUID válido del usuario en Keycloak (ej. 80000000-0000-4000-8000-000000000010).')
      return
    }
    setBusyId('create')
    setError(null)
    setFeedback(null)
    try {
      await createAdminMembership({ actorId: cleanActor, permissions: newPermissions })
      setFeedback('Usuario agregado con sus permisos correctamente.')
      setCreatingOpen(false)
      setNewActorId('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el usuario.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDeleteMember(member: AdminMembershipView) {
    setBusyId(member.membershipId)
    setError(null)
    setFeedback(null)
    try {
      await deleteAdminMembership(member.membershipId)
      setFeedback(`Membresía eliminada de ${member.organizationName}.`)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la membresía.')
    } finally {
      setBusyId(null)
    }
  }

  const pendingCount = requests.filter((r) => r.status === 'PENDING_APPROVAL').length
  const activeUsersOnPage = membershipsPage.items.filter((m) => m.status === 'ACTIVE').length

  return (
    <ModuleLayout
      showGlobalSearch
      idPrefix={tabsIdPrefix}
      activeTabId={activeTab}
      tabs={
        <ModuleTabs
          idPrefix={tabsIdPrefix}
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab as AdminTab)}
          tabs={[
            { id: 'users', label: 'Usuarios y permisos', count: membershipsPage.total },
            { id: 'requests', label: 'Solicitudes', count: pendingCount },
          ]}
        />
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2.5rem' }}>
        <CompactModuleHeader
          title="Administración Global"
          description="Controla usuarios, organizaciones, permisos por rol y aprobaciones de registro."
          searchPlaceholder={activeTab === 'users' ? 'Buscar usuario, organización o permiso...' : undefined}
          searchValue={activeTab === 'users' ? userSearch : undefined}
          onSearchChange={
            activeTab === 'users'
              ? (val) => {
                  setUserSearch(val)
                  setUserPage(0)
                }
              : undefined
          }
          actions={
            activeTab === 'users' ? (
              <Button size="sm" variant="primary" onClick={() => setCreatingOpen((v) => !v)}>
                {creatingOpen ? 'Cerrar formulario' : '+ Nuevo usuario'}
              </Button>
            ) : undefined
          }
        />

        <section
          aria-label="Métricas de administración"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}
        >
          <MetricCard title="Usuarios registrados" value={String(membershipsPage.total)} />
          <MetricCard title="Activos en esta página" value={String(activeUsersOnPage)} />
          <MetricCard title="Solicitudes pendientes" value={String(pendingCount)} />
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

        {activeTab === 'users' ? (
          <>
            {creatingOpen ? (
              <Card title="Registrar nueva membresía de usuario">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.84rem' }}>
                    <span>UUID del usuario (Keycloak / actorId)</span>
                    <input
                      type="text"
                      value={newActorId}
                      onChange={(e) => setNewActorId(e.target.value)}
                      placeholder="Ej. 80000000-0000-4000-8000-000000000010"
                      style={{
                        padding: '0.55rem 0.8rem',
                        borderRadius: '0.85rem',
                        border: '1px solid var(--border-default)',
                        background: 'var(--surface-sunken)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: '0.5rem',
                    }}
                  >
                    {ALL_PERMISSIONS.map((perm) => (
                      <label
                        key={perm.code}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '0.8rem',
                          background: 'var(--surface-sunken)',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={newPermissions.includes(perm.code)}
                          onChange={() =>
                            setNewPermissions((prev) =>
                              prev.includes(perm.code)
                                ? prev.filter((p) => p !== perm.code)
                                : [...prev, perm.code],
                            )
                          }
                        />
                        <span>{perm.label}</span>
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                    <Button size="sm" variant="secondary" onClick={() => setCreatingOpen(false)}>
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busyId === 'create'}
                      onClick={() => void handleCreateMember()}
                    >
                      Crear membresía
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}

            {editingMember ? (
              <Card title={`Editar permisos · ${editingMember.actorEmail || editingMember.actorId.slice(0, 8)}`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Organización: <strong>{editingMember.organizationName}</strong> · Rol detectado:{' '}
                    <strong>{resolveRoleLabel(draftPermissions)}</strong>
                  </p>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: '0.55rem',
                    }}
                  >
                    {ALL_PERMISSIONS.map((perm) => (
                      <label
                        key={perm.code}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: '0.85rem',
                          background: 'var(--surface-sunken)',
                          cursor: 'pointer',
                          fontSize: '0.82rem',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={draftPermissions.includes(perm.code)}
                          onChange={() => toggleDraftPermission(perm.code)}
                        />
                        <span>{perm.label}</span>
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
                    <Button variant="secondary" size="sm" onClick={() => setEditingMember(null)}>
                      Cancelar
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busyId === editingMember.membershipId}
                      onClick={() => void handleSavePermissions()}
                    >
                      Guardar permisos
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}

            <div className="table-container">
              {loading ? (
                <div style={{ padding: '1.5rem' }}>
                  <Spinner size="md" label="Cargando usuarios y permisos..." />
                </div>
              ) : membershipsPage.items.length === 0 ? (
                <EmptyState
                  title="Sin usuarios coincidentes"
                  description="Prueba con otro término de búsqueda por organización, correo o permiso."
                />
              ) : (
                <table className="app-table">
                  <thead className="app-table__head">
                    <tr>
                      <th className="app-table__th">Usuario / Organización</th>
                      <th className="app-table__th">Rol</th>
                      <th className="app-table__th">Permisos asignados</th>
                      <th className="app-table__th">Estado</th>
                      <th className="app-table__th app-table__th--right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="app-table__body">
                    {membershipsPage.items.map((member) => (
                      <tr key={member.membershipId}>
                        <td>
                          <strong>{member.actorEmail || `Usuario ${member.actorId.slice(0, 8)}`}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {member.organizationName}
                          </div>
                        </td>
                        <td>
                          <Badge variant="info">{resolveRoleLabel(member.permissions)}</Badge>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', maxWidth: '24rem' }}>
                            {member.permissions.length === 0 ? (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Sin permisos</span>
                            ) : (
                              member.permissions.map((perm) => (
                                <span
                                  key={perm}
                                  style={{
                                    fontSize: '0.7rem',
                                    padding: '0.12rem 0.45rem',
                                    borderRadius: '999px',
                                    background: 'var(--surface-sunken)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  {perm}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td>
                          <Badge variant={member.status === 'ACTIVE' ? 'success' : 'error'}>
                            {member.status === 'ACTIVE' ? 'Activo' : 'Revocado'}
                          </Badge>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === member.membershipId}
                              onClick={() => openPermissionsEditor(member)}
                            >
                              Permisos
                            </Button>
                            <Button
                              size="sm"
                              variant={member.status === 'ACTIVE' ? 'secondary' : 'primary'}
                              disabled={busyId === member.membershipId}
                              onClick={() => void handleToggleStatus(member)}
                            >
                              {member.status === 'ACTIVE' ? 'Revocar' : 'Activar'}
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === member.membershipId}
                              onClick={() => void handleDeleteMember(member)}
                            >
                              Eliminar
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {membershipsPage.total > 5 ? (
              <Pagination
                currentPage={membershipsPage.page}
                hasNext={membershipsPage.hasNext}
                onPageChange={(nextPage) => setUserPage(nextPage)}
                itemsCount={membershipsPage.items.length}
                itemLabel="usuario"
                itemLabelPlural="usuarios"
                totalPages={Math.max(1, Math.ceil(membershipsPage.total / 5))}
              />
            ) : null}
          </>
        ) : (
          <div className="table-container">
            {loading ? (
              <div style={{ padding: '1.5rem' }}>
                <Spinner size="md" label="Cargando solicitudes de registro..." />
              </div>
            ) : requests.length === 0 ? (
              <EmptyState
                title="Sin solicitudes registradas"
                description="Cuando un usuario nuevo complete su registro y pago en PayPal Sandbox aparecerá aquí para aprobación."
              />
            ) : (
              <table className="app-table">
                <thead className="app-table__head">
                  <tr>
                    <th className="app-table__th">Organización / RUC</th>
                    <th className="app-table__th">Solicitante</th>
                    <th className="app-table__th">Plan / Factura</th>
                    <th className="app-table__th">PayPal Sandbox</th>
                    <th className="app-table__th">Estado</th>
                    <th className="app-table__th app-table__th--right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="app-table__body">
                  {requests.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.organizationName}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          RUC {item.ruc} · {item.city}
                        </div>
                      </td>
                      <td>{item.applicantEmail}</td>
                      <td>
                        <strong>{item.planName}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          ${item.totalAmount} USD · {item.invoiceNumber}
                        </div>
                      </td>
                      <td>
                        <code>{item.paypalOrderId}</code>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Saldo restante: ${item.sandboxBalanceAfter}
                        </div>
                      </td>
                      <td>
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
                      <td style={{ textAlign: 'right' }}>
                        {item.status === 'PENDING_APPROVAL' ? (
                          <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={busyId === item.id}
                              onClick={() => void handleApprove(item)}
                            >
                              Aprobar
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === item.id}
                              onClick={() => void handleReject(item)}
                            >
                              Desaprobar
                            </Button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {item.reviewNotes ?? 'Procesada'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </ModuleLayout>
  )
}
