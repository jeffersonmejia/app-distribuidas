package com.erp.features.tenancy.api;

import java.util.Set;

import com.erp.features.identity.api.ActorId;

//SOLID: ISP — ESTE CONTRATO CREA UN TENANT NUEVO CON SU DUEÑO COMO ÚNICO MIEMBRO INICIAL.
//DEBE INVOCARSE DENTRO DE ActorTransactions PARA QUE TODO EL ALTA SEA ATÓMICA.
public interface TenantProvisioning {
    void provisionOwnedTenant(TenantId tenantId, ActorId owner, CompanyProfile profile, Set<String> permissions);
}
