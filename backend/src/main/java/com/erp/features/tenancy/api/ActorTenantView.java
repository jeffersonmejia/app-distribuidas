package com.erp.features.tenancy.api;

import java.util.List;
import java.util.UUID;

import com.erp.features.tenancy.domain.TenantStatus;

//SOLID: SRP — ESTE CONTRATO REPRESENTA UN TENANT ACTIVO, SU NOMBRE Y SUS PERMISOS PARA EL ACTOR AUTENTICADO.
public record ActorTenantView(UUID id, TenantStatus status, List<String> permissions, String name) {
    public ActorTenantView(UUID id, TenantStatus status, List<String> permissions) {
        this(id, status, permissions, null);
    }
}
