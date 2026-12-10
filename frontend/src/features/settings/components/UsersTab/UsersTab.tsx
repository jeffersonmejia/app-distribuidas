// SOLID: SRP — RENDERIZA LA LISTA DE SOLO LECTURA DE USUARIOS Y ROLES CON BÚSQUEDA, FILTRO Y PAGINACIÓN.

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Input, Select } from '../../../../components/forms'
import { Table, type TableColumn } from '../../../../components/ui/Table'
import { Badge, Button } from '../../../../components/ui'
import { Pagination } from '../../../../components/navigation/Pagination'
import { Alert, EmptyState, Spinner } from '../../../../components/feedback'
import { SettingsApiError, type SettingsRepository } from '../../services'
import type { SettingsUser, SettingsUserStatus } from '../../types'
import './UsersTab.css'

const COLUMNS: TableColumn[] = [
  { key: 'fullName', label: 'Nombre' },
  { key: 'email', label: 'Correo' },
  { key: 'role', label: 'Rol' },
  { key: 'status', label: 'Estado', align: 'center' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
]

type LoadState = 'loading' | 'success' | 'error'

export interface UsersTabProps {
  repository: SettingsRepository
  onTotalLoaded?: (total: number) => void
}

export function UsersTab({ repository, onTotalLoaded }: UsersTabProps) {
  const baseId = useId()
  const [users, setUsers] = useState<SettingsUser[]>([])
  const [page, setPage] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<SettingsUserStatus | ''>('')
  const [reloadKey, setReloadKey] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let ignore = false

    repository
      .listUsers(
        {
          search: search || undefined,
          status: statusFilter || undefined,
        },
        page,
      )
      .then((res) => {
        if (ignore) return
        setUsers(res.items)
        setHasNext(res.hasNext)
        setErrorMessage(null)
        setLoadState('success')
        if (!search && !statusFilter && page === 0) {
          onTotalLoaded?.(res.total)
        }
      })
      .catch((err) => {
        if (ignore) return
        const msg =
          err instanceof SettingsApiError && err.kind === 'service_unavailable'
            ? err.message
            : err instanceof Error
              ? err.message
              : 'No se pudo cargar el listado de usuarios.'
        setErrorMessage(msg)
        setLoadState('error')
      })

    return () => {
      ignore = true
    }
  }, [repository, page, search, statusFilter, reloadKey, onTotalLoaded])

  function handleSearchChange(value: string) {
    setSearchInput(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setLoadState('loading')
      setSearch(value)
      setPage(0)
    }, 300)
  }

  function handleStatusChange(next: SettingsUserStatus | '') {
    setLoadState('loading')
    setStatusFilter(next)
    setPage(0)
  }

  function handlePageChange(next: number) {
    setLoadState('loading')
    setPage(next)
  }

  function handleRetry() {
    setLoadState('loading')
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  let content: ReactNode
  if (loadState === 'loading') {
    content = (
      <div className="users-tab__state" role="status">
        <Spinner size="lg" label="Cargando directorio de usuarios..." />
      </div>
    )
  } else if (loadState === 'error') {
    content = (
      <div className="users-tab__error-box">
        <Alert variant="error" title="Error al cargar usuarios">
          {errorMessage}
        </Alert>
        <div>
          <Button variant="secondary" size="sm" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
      </div>
    )
  } else if (users.length === 0) {
    content = (
      <EmptyState
        title="Sin usuarios coincidentes"
        description={
          search || statusFilter
            ? 'No se encontraron usuarios con los criterios seleccionados.'
            : 'No hay usuarios registrados para esta organización.'
        }
      />
    )
  } else {
    content = (
      <>
        <Table columns={COLUMNS} ariaLabel="Directorio de usuarios de la organización">
          {users.map((user) => (
            <tr key={user.id} className="users-tab__row">
              <td className="users-tab__cell users-tab__name">{user.fullName}</td>
              <td className="users-tab__cell users-tab__email">{user.email}</td>
              <td className="users-tab__cell">
                <Badge variant="info">{user.role}</Badge>
              </td>
              <td className="users-tab__cell users-tab__cell--center">
                <Badge variant={user.status === 'ACTIVE' ? 'success' : 'neutral'}>
                  {user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
                </Badge>
              </td>
            </tr>
          ))}
        </Table>

        <Pagination
          currentPage={page}
          hasNext={hasNext}
          onPageChange={handlePageChange}
          isLoading={false}
          itemsCount={users.length}
          itemLabel="usuario"
          itemLabelPlural="usuarios"
        />
      </>
    )
  }

  return (
    <section className="users-tab" aria-label="Usuarios y roles">
      <div className="users-tab__header">
        <div>
          <h2 className="users-tab__title">Usuarios y roles</h2>
          <p className="users-tab__subtitle">
            Consulta de miembros activos e inactivos asociados a la organización actual.
          </p>
        </div>
      </div>

      <Alert variant="info" title="Gestión centralizada en el servidor">
        Los permisos, invitaciones y asignaciones de roles los gestiona directamente el servidor de identidad; esta vista es exclusivamente de consulta.
      </Alert>

      <div className="users-tab__filters">
        <div className="users-tab__search">
          <Input
            id={`${baseId}-search`}
            label="Buscar usuario"
            type="search"
            placeholder="Buscar por nombre, correo o rol..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="users-tab__status-filter">
          <Select
            id={`${baseId}-status`}
            label="Filtrar por estado"
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={(e) => handleStatusChange(e.target.value as SettingsUserStatus | '')}
          />
        </div>
      </div>

      {content}
    </section>
  )
}
