package com.erp.features.tenancy.api;

import java.util.List;
import java.util.UUID;

import com.erp.features.tenancy.domain.TenantStatus;

//SOLID: SRP — ESTE CONTRATO REPRESENTA UN TENANT ACTIVO Y SUS PERMISOS PARA EL ACTOR AUTENTICADO.
public record ActorTenantView(UUID id, TenantStatus status, List<String> permissions) { }
