// SOLID: SRP — DEFINE LOS TIPOS Y CONTRATOS DE CONFIGURACIÓN DE LA ORGANIZACIÓN.

export interface OrganizationSettings {
  organizationCode: string
  legalName: string
  ruc: string
  currency: 'USD'
  phone: string
  fiscalAddress: string
  taxEmail: string
}

export interface OrganizationSettingsInput {
  legalName: string
  ruc: string
  phone: string
  fiscalAddress: string
  taxEmail: string
}
