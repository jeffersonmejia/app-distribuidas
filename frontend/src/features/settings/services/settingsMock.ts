// SOLID: SRP — IMPLEMENTA EL REPOSITORIO SIMULADO DE CONFIGURACIÓN AISLADO POR TENANT.

import type {
  OrganizationSettings,
  OrganizationSettingsInput,
  SettingsUser,
  SettingsUserFilters,
  SettingsUserPage,
} from '../types'
import { SettingsApiError, type SettingsRepository } from './settingsRepository'
import { MOCK_USER } from '../../identity/services/sessionMock'

const DEFAULT_TENANT_ID = MOCK_USER.tenantId
const PAGE_SIZE = 5
const LATENCY_MS = 250

const SEED_BY_TENANT: Record<string, OrganizationSettings> = {
  'tnt-andina-001': {
    organizationCode: 'AND-001-EC',
    legalName: 'Andina Importaciones S.A.',
    ruc: '1792348561001',
    currency: 'USD',
    phone: '+593 2 299 6500',
    fiscalAddress: 'Av. República del Salvador N36-140 y Naciones Unidas, Quito, Pichincha',
    taxEmail: 'tributacion@andina.ficcion.test',
  },
  'tnt-pacifico-002': {
    organizationCode: 'PAC-002-EC',
    legalName: 'Naviera del Pacífico S.A.',
    ruc: '0991234567001',
    currency: 'USD',
    phone: '+593 4 256 8900',
    fiscalAddress: 'Av. Malecón Simón Bolívar 1200, Guayaquil, Guayas',
    taxEmail: 'facturacion@pacifico.ficcion.test',
  },
  'tnt-austro-003': {
    organizationCode: 'AUS-003-EC',
    legalName: 'Constructora del Austro Cía. Ltda.',
    ruc: '0190876543001',
    currency: 'USD',
    phone: '+593 7 284 3210',
    fiscalAddress: 'Av. Solano 4-55 y 12 de Abril, Cuenca, Azuay',
    taxEmail: 'contabilidad@austro.ficcion.test',
  },
}

const USERS_BY_TENANT: Record<string, SettingsUser[]> = {
  'tnt-andina-001': [
    { id: 'usr-and-01', fullName: 'Carlos Alberto Mendoza', email: 'carlos.mendoza@ficcion.test', role: 'Administrador Comercial', status: 'ACTIVE' },
    { id: 'usr-and-02', fullName: 'Lucía del Carmen Viteri', email: 'lucia.viteri@ficcion.test', role: 'Contadora General', status: 'ACTIVE' },
    { id: 'usr-and-03', fullName: 'Mateo Sebastián León', email: 'mateo.leon@ficcion.test', role: 'Vendedor POS', status: 'ACTIVE' },
    { id: 'usr-and-04', fullName: 'Valeria Sofía Espinoza', email: 'valeria.espinoza@ficcion.test', role: 'Gestora de Inventario', status: 'ACTIVE' },
    { id: 'usr-and-05', fullName: 'Gabriel Alejandro Salazar', email: 'gabriel.salazar@ficcion.test', role: 'Líder de Proyectos', status: 'ACTIVE' },
    { id: 'usr-and-06', fullName: 'Camila Mercedes Benítez', email: 'camila.benitez@ficcion.test', role: 'Analista de Marketing', status: 'ACTIVE' },
    { id: 'usr-and-07', fullName: 'Andrés Eduardo Proaño', email: 'andres.proano@ficcion.test', role: 'Vendedor POS', status: 'ACTIVE' },
    { id: 'usr-and-08', fullName: 'Paola Fernanda Zurita', email: 'paola.zurita@ficcion.test', role: 'Asistente Contable', status: 'ACTIVE' },
    { id: 'usr-and-09', fullName: 'Diego Mauricio Herrera', email: 'diego.herrera@ficcion.test', role: 'Supervisor de Bodega', status: 'INACTIVE' },
    { id: 'usr-and-10', fullName: 'Mariana Isabel Cordero', email: 'mariana.cordero@ficcion.test', role: 'Coordinadora CRM', status: 'ACTIVE' },
    { id: 'usr-and-11', fullName: 'Santiago Javier Naranjo', email: 'santiago.naranjo@ficcion.test', role: 'Auditor Interno', status: 'INACTIVE' },
    { id: 'usr-and-12', fullName: 'Elena Cristina Jaramillo', email: 'elena.jaramillo@ficcion.test', role: 'Especialista Tributario', status: 'ACTIVE' },
  ],
  'tnt-pacifico-002': [
    { id: 'usr-pac-01', fullName: 'Daniela Rocío Zambrano', email: 'daniela.zambrano@pacifico.test', role: 'Administradora', status: 'ACTIVE' },
    { id: 'usr-pac-02', fullName: 'Andrés Felipe Morales', email: 'andres.morales@pacifico.test', role: 'Operador Logístico', status: 'ACTIVE' },
  ],
  'tnt-austro-003': [
    { id: 'usr-aus-01', fullName: 'Joaquín Ignacio Cordero', email: 'joaquin.cordero@austro.test', role: 'Director de Obra', status: 'ACTIVE' },
    { id: 'usr-aus-02', fullName: 'Beatriz Elena Ordóñez', email: 'beatriz.ordonez@austro.test', role: 'Contadora', status: 'INACTIVE' },
  ],
}

let orgStores = new Map<string, OrganizationSettings>()

function initStores(): void {
  orgStores = new Map<string, OrganizationSettings>()
  for (const [tenantId, data] of Object.entries(SEED_BY_TENANT)) {
    orgStores.set(tenantId, { ...data })
  }
}

initStores()

function delay(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isValidRuc(value: string): boolean {
  return /^\d{13}$/.test(value)
}

function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return /^[+\d][\d\s()-]{6,22}$/.test(value) && digits.length >= 7
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

// SOLID: SRP — ADMINISTRA DATOS ORGANIZACIONALES SIMULADOS POR TENANT EN MEMORIA.
export class SettingsMockRepository implements SettingsRepository {
  private explicitTenantId?: string

  constructor(explicitTenantId?: string) {
    this.explicitTenantId = explicitTenantId
  }

  private getTenantId(): string {
    return this.explicitTenantId ?? DEFAULT_TENANT_ID
  }

  private getOrgStore(): OrganizationSettings {
    const tenantId = this.getTenantId()
    if (!orgStores.has(tenantId)) {
      orgStores.set(tenantId, {
        organizationCode: `ORG-${tenantId.slice(-4).toUpperCase()}`,
        legalName: 'Organización Demo S.A.S.',
        ruc: '1790000001001',
        currency: 'USD',
        phone: '+593 2 200 0000',
        fiscalAddress: 'Dirección principal no registrada',
        taxEmail: 'tributacion@demo.ficcion.test',
      })
    }
    return orgStores.get(tenantId)!
  }

  async getOrganizationSettings(): Promise<OrganizationSettings> {
    await delay()
    return { ...this.getOrgStore() }
  }

  async updateOrganizationSettings(input: OrganizationSettingsInput): Promise<OrganizationSettings> {
    await delay()
    const legalName = input.legalName.trim()
    const ruc = input.ruc.trim()
    const phone = input.phone.trim()
    const fiscalAddress = input.fiscalAddress.trim()
    const taxEmail = input.taxEmail.trim()

    if (!legalName || legalName.length < 2) {
      throw new SettingsApiError('La razón social es obligatoria.', 'validation', 'INVALID_LEGAL_NAME')
    }
    if (!isValidRuc(ruc)) {
      throw new SettingsApiError('El RUC debe tener exactamente 13 dígitos numéricos.', 'validation', 'INVALID_RUC')
    }
    if (!isValidPhone(phone)) {
      throw new SettingsApiError('Ingresa un teléfono corporativo válido.', 'validation', 'INVALID_PHONE')
    }
    if (!fiscalAddress) {
      throw new SettingsApiError('La dirección fiscal principal es obligatoria.', 'validation', 'INVALID_ADDRESS')
    }
    if (!isValidEmail(taxEmail)) {
      throw new SettingsApiError('Ingresa un correo electrónico tributario válido.', 'validation', 'INVALID_EMAIL')
    }

    const current = this.getOrgStore()
    const updated: OrganizationSettings = {
      ...current,
      legalName,
      ruc,
      phone,
      fiscalAddress,
      taxEmail,
    }
    orgStores.set(this.getTenantId(), updated)
    return { ...updated }
  }

  async listUsers(filters: SettingsUserFilters = {}, page = 0): Promise<SettingsUserPage> {
    await delay()
    if (!Number.isInteger(page) || page < 0) {
      throw new SettingsApiError('La página solicitada no es válida.', 'validation', 'INVALID_PAGE')
    }
    const tenantUsers = USERS_BY_TENANT[this.getTenantId()] ?? []
    let filtered = [...tenantUsers]

    const search = filters.search?.trim().toLowerCase()
    if (search) {
      filtered = filtered.filter(
        (u) =>
          u.fullName.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.role.toLowerCase().includes(search),
      )
    }
    if (filters.status) {
      filtered = filtered.filter((u) => u.status === filters.status)
    }

    const start = page * PAGE_SIZE
    const items = filtered.slice(start, start + PAGE_SIZE).map((u) => ({ ...u }))
    return {
      items,
      page,
      size: PAGE_SIZE,
      hasNext: start + PAGE_SIZE < filtered.length,
      total: filtered.length,
    }
  }
}

export function resetSettingsMockStore(): void {
  initStores()
}
