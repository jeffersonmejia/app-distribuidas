import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsPage } from './SettingsPage'
import { SettingsApiError, SettingsMockRepository, type SettingsRepository } from '../../services'
import type {
  OrganizationSettings,
  OrganizationSettingsInput,
  SettingsUser,
  SettingsUserFilters,
  SettingsUserPage,
} from '../../types'
import { cleanupSessionTestState, renderWithProviders } from '../../../../test/renderWithProviders'

const BASE_USERS: SettingsUser[] = Array.from({ length: 8 }, (_, idx) => ({
  id: `usr-${idx + 1}`,
  fullName: `Usuario Demo ${idx + 1}`,
  email: `usuario${idx + 1}@ficcion.test`,
  role: idx === 0 ? 'Administrador Comercial' : 'Vendedor POS',
  status: idx % 2 === 0 ? 'ACTIVE' : 'INACTIVE',
}))

const BASE_ORG: OrganizationSettings = {
  organizationCode: 'AND-001-EC',
  legalName: 'Andina Importaciones S.A.',
  ruc: '1792348561001',
  currency: 'USD',
  phone: '+593 2 299 6500',
  fiscalAddress: 'Av. República del Salvador N36-140, Quito',
  taxEmail: 'tributacion@andina.ficcion.test',
}

function createRepo(overrides?: Partial<SettingsRepository>): SettingsRepository {
  return {
    getOrganizationSettings: vi.fn(async () => ({ ...BASE_ORG })),
    updateOrganizationSettings: vi.fn(async (input: OrganizationSettingsInput) => ({
      ...BASE_ORG,
      ...input,
    })),
    listUsers: vi.fn(async (filters: SettingsUserFilters = {}, page = 0): Promise<SettingsUserPage> => {
      let filtered = [...BASE_USERS]
      if (filters.search) {
        const q = filters.search.toLowerCase()
        filtered = filtered.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      }
      if (filters.status) {
        filtered = filtered.filter((u) => u.status === filters.status)
      }
      const start = page * 5
      return {
        items: filtered.slice(start, start + 5),
        page,
        size: 5,
        hasNext: start + 5 < filtered.length,
        total: filtered.length,
      }
    }),
    ...overrides,
  }
}

describe('SettingsPage — Pestaña Empresa', () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL

  beforeEach(() => {
    cleanupSessionTestState()
    URL.createObjectURL = vi.fn(() => 'blob:mock-logo-url')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    cleanupSessionTestState()
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
  })

  it('muestra hero Stitch, código de organización sin UUID y datos de empresa', async () => {
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    expect(screen.getByText('PANEL DE ADMINISTRACIÓN GLOBAL')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Configuración' })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Organización: AND-001-EC')).toBeInTheDocument()
    })

    expect(screen.getByText('Ambiente SRI: Producción')).toBeInTheDocument()
    expect(screen.getByText('Válido SRI')).toBeInTheDocument()
    expect(screen.getByText('Oficial Ecuador')).toBeInTheDocument()

    const currencyInput = screen.getByLabelText(/Moneda predeterminada/i)
    expect(currencyInput).toBeDisabled()
    expect(currencyInput).toHaveValue('USD - Dólar estadounidense ($)')
  })

  it('compacta el logotipo en una fila y distribuye los campos en tres columnas por sección', async () => {
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    const logoTitle = await screen.findByText('Logotipo corporativo')
    const logoPanel = logoTitle.closest('.org-tab__logo-panel')
    expect(logoPanel).not.toBeNull()

    const scope = within(logoPanel as HTMLElement)
    expect(scope.getByRole('button', { name: 'Cambiar logotipo' })).toBeInTheDocument()
    expect(scope.getByText(/Especificación: PNG o SVG hasta 2 MB/i)).toBeInTheDocument()
    expect(logoPanel?.querySelector('.org-tab__logo-box')).not.toBeNull()

    const identity = screen.getByRole('region', { name: 'Identidad' })
    const contact = screen.getByRole('region', { name: 'Contacto' })

    expect(within(identity).getAllByRole('textbox')).toHaveLength(3)
    expect(within(contact).getAllByRole('textbox')).toHaveLength(3)
    expect(identity.querySelector('.org-tab__grid--identity')).not.toBeNull()
    expect(contact.querySelector('.org-tab__grid--contact')).not.toBeNull()
  })

  it('soporta navegación por teclado en el tablist (flechas, Home y End)', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    const tabEmpresa = await screen.findByRole('tab', { name: /Empresa/i })
    const tabUsuarios = screen.getByRole('tab', { name: /Usuarios y roles/i })
    const tabApariencia = screen.getByRole('tab', { name: /Apariencia/i })

    tabEmpresa.focus()
    expect(tabEmpresa).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowRight}')
    expect(tabUsuarios).toHaveFocus()
    expect(tabUsuarios).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{End}')
    expect(tabApariencia).toHaveFocus()
    expect(tabApariencia).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{Home}')
    expect(tabEmpresa).toHaveFocus()
    expect(tabEmpresa).toHaveAttribute('aria-selected', 'true')
  })

  it('valida formato PNG/SVG y tamaño <= 2MB del logotipo, usa Object URL y revoca al desmontar', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { unmount } = renderWithProviders(<SettingsPage repository={createRepo()} />, {
      initialPath: '/settings',
    })

    const fileInput = (await screen.findByLabelText(/Seleccionar archivo de logotipo/i)) as HTMLInputElement

    const invalidFile = new File(['texto'], 'documento.txt', { type: 'text/plain' })
    await user.upload(fileInput, invalidFile)
    expect(await screen.findByRole('alert')).toHaveTextContent(/Formato no permitido/i)

    const oversizedFile = new File([new Uint8Array(2 * 1024 * 1024 + 10)], 'big.png', { type: 'image/png' })
    await user.upload(fileInput, oversizedFile)
    expect(await screen.findByRole('alert')).toHaveTextContent(/2 MB/i)

    const validPng = new File(['png-bytes'], 'logo-andina.png', { type: 'image/png' })
    await user.upload(fileInput, validPng)

    const img = await screen.findByRole('img', { name: 'Vista previa del logotipo corporativo' })
    expect(img).toHaveAttribute('src', 'blob:mock-logo-url')

    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-logo-url')
  })

  it('valida RUC, teléfono y correo en cliente con aria-describedby y muestra éxito solo tras respuesta del repositorio', async () => {
    const user = userEvent.setup()
    let resolveSave!: (value: OrganizationSettings) => void
    const savePromise = new Promise<OrganizationSettings>((resolve) => {
      resolveSave = resolve
    })
    const repo = createRepo({
      updateOrganizationSettings: vi.fn(() => savePromise),
    })

    renderWithProviders(<SettingsPage repository={repo} />, { initialPath: '/settings' })

    const rucInput = await screen.findByLabelText(/RUC/i)
    const emailInput = screen.getByLabelText(/Correo tributario/i)
    const saveBtn = screen.getByRole('button', { name: /Guardar cambios/i })

    expect(saveBtn).toBeDisabled()

    await user.clear(rucInput)
    await user.type(rucInput, '12345')
    await user.clear(emailInput)
    await user.type(emailInput, 'mal-correo')

    expect(saveBtn).toBeEnabled()
    await user.click(saveBtn)

    expect(rucInput).toHaveAttribute('aria-invalid', 'true')
    expect(rucInput).toHaveAccessibleDescription(/exactamente 13 dígitos/i)
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput).toHaveAccessibleDescription(/correo electrónico tributario válido/i)
    expect(repo.updateOrganizationSettings).not.toHaveBeenCalled()

    await user.clear(rucInput)
    await user.type(rucInput, '1792348569001')
    await user.clear(emailInput)
    await user.type(emailInput, 'nuevo@andina.ficcion.test')

    await user.click(saveBtn)
    expect(saveBtn).toHaveAttribute('aria-busy', 'true')
    expect(saveBtn).toBeDisabled()
    expect(screen.queryByText(/guardaron correctamente/i)).not.toBeInTheDocument()

    resolveSave({
      ...BASE_ORG,
      ruc: '1792348569001',
      taxEmail: 'nuevo@andina.ficcion.test',
    })

    expect(await screen.findByText(/guardaron correctamente/i)).toBeInTheDocument()
  })

  it('solicita confirmación al cancelar si hay cambios y restaura valores originales', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    const nameInput = await screen.findByLabelText(/Nombre \/ Razón social/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Otro Nombre Temporal')

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Restaurar valores' }))
    expect(nameInput).toHaveValue(BASE_ORG.legalName)
  })

  it('muestra estado de error seguro cuando el repositorio falla y permite reintentar', async () => {
    const user = userEvent.setup()
    const repo = createRepo({
      getOrganizationSettings: vi
        .fn()
        .mockRejectedValueOnce(new SettingsApiError('Servicio de configuración en backend no disponible todavía.', 'service_unavailable'))
        .mockResolvedValueOnce({ ...BASE_ORG }),
    })

    renderWithProviders(<SettingsPage repository={repo} />, { initialPath: '/settings' })

    expect(await screen.findByRole('alert')).toHaveTextContent(/no disponible todavía/i)

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Organización: AND-001-EC')).toBeInTheDocument()
  })

  it('muestra la pestaña Usuarios y roles de solo lectura con búsqueda, filtro, paginación máx. 5 y aviso de servidor', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    const tabUsuarios = await screen.findByRole('tab', { name: /Usuarios y roles/i })
    await waitFor(() => {
      expect(tabUsuarios).toHaveTextContent('8')
    })

    await user.click(tabUsuarios)

    expect(await screen.findByText('Usuario Demo 1')).toBeInTheDocument()
    expect(screen.getByText(/gestiona directamente el servidor/i)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegación de páginas' })).toHaveTextContent(
      'Mostrando 5 usuarios (Página 1)',
    )
    expect(screen.queryByRole('button', { name: /crear|editar|eliminar/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /ir a página siguiente/i }))
    expect(await screen.findByText('Usuario Demo 6')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegación de páginas' })).toHaveTextContent(
      'Mostrando 3 usuarios (Página 2)',
    )

    await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'INACTIVE')
    await waitFor(() => {
      expect(screen.getByText('Usuario Demo 2')).toBeInTheDocument()
      expect(screen.queryByText('Usuario Demo 1')).not.toBeInTheDocument()
    })

    await user.selectOptions(screen.getByLabelText('Filtrar por estado'), '')
    await user.type(screen.getByLabelText('Buscar usuario'), 'Demo 7')
    await waitFor(() => {
      expect(screen.getByText('Usuario Demo 7')).toBeInTheDocument()
    })

    await user.clear(screen.getByLabelText('Buscar usuario'))
    await user.type(screen.getByLabelText('Buscar usuario'), 'Inexistente XYZ')
    expect(await screen.findByText('Sin usuarios coincidentes')).toBeInTheDocument()
  })

  it('muestra error y permite reintentar en la pestaña Usuarios y roles si falla listUsers', async () => {
    const user = userEvent.setup()
    let calls = 0
    const repo = createRepo({
      listUsers: vi.fn().mockImplementation(async () => {
        calls += 1
        if (calls <= 2) throw new SettingsApiError('Error simulado en directorio.', 'service_unavailable')
        return {
          items: [
            {
              id: 'usr-1',
              fullName: 'Usuario Recuperado',
              email: 'recuperado@andina.ficcion.test',
              role: 'Administrador',
              status: 'ACTIVE' as const,
            },
          ],
          page: 0,
          size: 5,
          total: 1,
          hasNext: false,
        }
      }),
    })

    renderWithProviders(<SettingsPage repository={repo} />, { initialPath: '/settings' })
    await user.click(await screen.findByRole('tab', { name: /Usuarios y roles/i }))

    expect(await screen.findByText('Error simulado en directorio.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Usuario Recuperado')).toBeInTheDocument()
  })

  it('muestra la pestaña Apariencia únicamente con tema claro y bloque WCAG AA sin selector ni modo oscuro', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })

    await user.click(await screen.findByRole('tab', { name: /Apariencia/i }))

    expect(screen.getByRole('heading', { level: 3, name: 'Claro' })).toBeInTheDocument()
    expect(screen.getByText('Accesibilidad y ergonomía visual')).toBeInTheDocument()
    expect(screen.getByText(/WCAG AA/i)).toBeInTheDocument()
    expect(screen.queryByText(/Oscuro/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('sincroniza el contador de la pestaña Usuarios y roles con el total real del mock', async () => {
    const user = userEvent.setup()
    const realMock = new SettingsMockRepository('tnt-andina-001')
    renderWithProviders(<SettingsPage repository={realMock} />, { initialPath: '/settings' })

    const tabUsuarios = await screen.findByRole('tab', { name: /Usuarios y roles/i })
    await waitFor(() => {
      expect(tabUsuarios).toHaveTextContent('12')
    })

    await user.click(tabUsuarios)
    expect(await screen.findByText('Carlos Alberto Mendoza')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegación de páginas' })).toHaveTextContent(
      'Mostrando 5 usuarios (Página 1)',
    )
    await user.click(screen.getByRole('button', { name: /ir a página siguiente/i }))
    expect(await screen.findByRole('navigation', { name: 'Navegación de páginas' })).toHaveTextContent(
      'Mostrando 5 usuarios (Página 2)',
    )
    await user.click(screen.getByRole('button', { name: /ir a página siguiente/i }))
    expect(await screen.findByRole('navigation', { name: 'Navegación de páginas' })).toHaveTextContent(
      'Mostrando 2 usuarios (Página 3)',
    )
    expect(tabUsuarios).toHaveTextContent('12')
  })

  it('acepta blob URL con origen y rechaza URLs inseguras al previsualizar logotipo', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const validBlob = 'blob:http://localhost:5173/550e8400-e29b-41d4-a716-446655440000'
    const unsafeBlob = 'blob:http://localhost/<script>'
    URL.createObjectURL = vi
      .fn()
      .mockReturnValueOnce(unsafeBlob)
      .mockReturnValueOnce(validBlob)

    renderWithProviders(<SettingsPage repository={createRepo()} />, { initialPath: '/settings' })
    const fileInput = (await screen.findByLabelText(/Seleccionar archivo de logotipo/i)) as HTMLInputElement

    const validPng = new File(['png-bytes'], 'logo.png', { type: 'image/png' })
    await user.upload(fileInput, validPng)
    expect(await screen.findByRole('alert')).toHaveTextContent(/vista previa local/i)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(unsafeBlob)

    await user.upload(fileInput, validPng)
    const img = await screen.findByRole('img', { name: 'Vista previa del logotipo corporativo' })
    expect(img).toHaveAttribute('src', validBlob)
  })
})
