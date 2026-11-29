package com.erp.features.identity.infrastructure.security;

import com.erp.features.identity.api.AuthenticatedActor;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("security-probe")
class AuthProbeController {
    private final AuthenticatedActor actor;

    AuthProbeController(AuthenticatedActor actor) {
        this.actor = actor;
    }

    @GetMapping("/private/actor")
    String actorId() {
        return actor.actorId().value().toString();
    }

    @PostMapping("/private/action")
    String stateChangingAction() {
        return "ok";
    }

    @PostMapping({"/api/v1/crm/customers", "/api/v1/crm/customers/probe"})
    String crmAction() {
        return actor.actorId().value().toString();
    }
}
