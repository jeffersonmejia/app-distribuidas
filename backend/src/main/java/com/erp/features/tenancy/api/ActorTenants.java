package com.erp.features.tenancy.api;

import java.util.List;

//SOLID: ISP — ESTE CONTRATO EXPONE SOLO EL DESCUBRIMIENTO DE TENANTS ACTIVOS DEL ACTOR AUTENTICADO.
public interface ActorTenants {
    List<ActorTenantView> listActiveTenants();
}
