package com.erp.features.identity.presentation.controller;

import java.util.List;
import java.util.UUID;

import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.ActorTenantView;
import com.erp.features.tenancy.api.ActorTenants;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — ESTE CONTROLADOR EXPONE LA IDENTIDAD AUTENTICADA Y SUS TENANTS ACTIVOS.
@RestController
@RequestMapping("/api/v1/identity")
public class IdentityController {
    private final AuthenticatedActor authenticatedActor;
    private final ActorTenants actorTenants;

    public IdentityController(AuthenticatedActor authenticatedActor, ActorTenants actorTenants) {
        this.authenticatedActor = authenticatedActor;
        this.actorTenants = actorTenants;
    }

    @GetMapping("/me")
    public IdentityMeResponse me() {
        return new IdentityMeResponse(
                authenticatedActor.actorId().value(),
                actorTenants.listActiveTenants());
    }

    //SOLID: SRP — ESTE CONTRATO TRANSPORTA EL ACTOR AUTENTICADO Y SUS TENANTS ACTIVOS.
    public record IdentityMeResponse(UUID actorId, List<ActorTenantView> tenants) { }
}
