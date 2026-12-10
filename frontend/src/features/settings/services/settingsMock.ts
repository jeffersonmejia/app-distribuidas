// SOLID: SRP — IMPLEMENTA EL REPOSITORIO SIMULADO DE CONFIGURACIÓN AISLADO POR TENANT.

import type { OrganizationSettings, OrganizationSettingsInput } from '../types'
import { SettingsApiError, type SettingsRepository } from './settingsRepository'
import { MOCK_USER } from '../../identity/services/sessionMock'

const DEFAULT_TENANT_ID = MOCK_USER.tenantId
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
}

export function resetSettingsMockStore(): void {
  initStores()
}
