// SOLID: OCP — PROVEE EL REPOSITORIO DE FACTURACIÓN SEGÚN VITE_DATA_SOURCE (mock O api).

import type { BillingRepository } from './billingRepository'
import { BillingApiRepository } from './billingApi'
import { BillingMockRepository } from './billingMock'

export * from './billingRepository'
export * from './billingApi'
export * from './billingMock'
export * from './paypalSdk'

let instance: BillingRepository | null = null

export function getBillingRepository(): BillingRepository {
  if (instance) {
    return instance
  }
  const dataSource = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase().trim()
  instance = dataSource === 'api' ? new BillingApiRepository() : new BillingMockRepository()
  return instance
}

export function setBillingRepository(repository: BillingRepository | null): void {
  instance = repository
}
