import { beforeEach, describe, expect, it } from 'vitest'
import {
  SettingsMockRepository,
  SettingsApiError,
  getSettingsRepository,
  resetSettingsMockStore,
  setSettingsRepositoryForTesting,
} from './index'

describe('SettingsMockRepository', () => {
  let repo: SettingsMockRepository

  beforeEach(() => {
    resetSettingsMockStore()
    setSettingsRepositoryForTesting(null)
    repo = new SettingsMockRepository()
  })

  it('obtiene la configuración inicial aislada por tenantId sin exponer UUID', async () => {
    const andina = await repo.getOrganizationSettings()
    expect(andina.organizationCode).toBe('AND-001-EC')
    expect(andina.ruc).toBe('1792348561001')
    expect(andina.currency).toBe('USD')

    const pacificoRepo = new SettingsMockRepository('tnt-pacifico-002')
    const pacifico = await pacificoRepo.getOrganizationSettings()
    expect(pacifico.organizationCode).toBe('PAC-002-EC')
    expect(pacifico.ruc).toBe('0991234567001')
  })

  it('valida razón social, RUC de 13 dígitos, teléfono, dirección y correo al guardar', async () => {
    const base = await repo.getOrganizationSettings()

    await expect(
      repo.updateOrganizationSettings({ ...base, legalName: 'A' }),
    ).rejects.toMatchObject({ kind: 'validation', code: 'INVALID_LEGAL_NAME' })

    await expect(
      repo.updateOrganizationSettings({ ...base, ruc: '179234856' }),
    ).rejects.toMatchObject({ kind: 'validation', code: 'INVALID_RUC' })

    await expect(
      repo.updateOrganizationSettings({ ...base, phone: '123' }),
    ).rejects.toMatchObject({ kind: 'validation', code: 'INVALID_PHONE' })

    await expect(
      repo.updateOrganizationSettings({ ...base, fiscalAddress: '   ' }),
    ).rejects.toMatchObject({ kind: 'validation', code: 'INVALID_ADDRESS' })

    await expect(
      repo.updateOrganizationSettings({ ...base, taxEmail: 'correo-invalido' }),
    ).rejects.toMatchObject({ kind: 'validation', code: 'INVALID_EMAIL' })
  })

  it('actualiza los datos de la organización sin afectar otros tenants', async () => {
    const pacificoRepo = new SettingsMockRepository('tnt-pacifico-002')
    const beforePacifico = await pacificoRepo.getOrganizationSettings()

    const updated = await repo.updateOrganizationSettings({
      legalName: 'Andina Comercial Renovada S.A.',
      ruc: '1792348569001',
      phone: '+593 2 300 1122',
      fiscalAddress: 'Av. Amazonas N40-100, Quito',
      taxEmail: 'fiscal@andina-renovada.test',
    })

    expect(updated.legalName).toBe('Andina Comercial Renovada S.A.')
    expect(updated.ruc).toBe('1792348569001')

    const afterPacifico = await pacificoRepo.getOrganizationSettings()
    expect(afterPacifico.ruc).toBe(beforePacifico.ruc)
  })

  it('devuelve error seguro cuando VITE_DATA_SOURCE=api', async () => {
    const original = import.meta.env.VITE_DATA_SOURCE
    import.meta.env.VITE_DATA_SOURCE = 'api'
    setSettingsRepositoryForTesting(null)

    const apiRepo = getSettingsRepository()
    await expect(apiRepo.getOrganizationSettings()).rejects.toSatisfy((err: unknown) => {
      return err instanceof SettingsApiError && err.kind === 'service_unavailable'
    })

    import.meta.env.VITE_DATA_SOURCE = original
    setSettingsRepositoryForTesting(null)
  })
})
