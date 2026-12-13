package com.erp.features.identity.presentation.controller;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import com.erp.features.identity.infrastructure.security.SecurityAuthenticatedActor;
import com.erp.features.identity.infrastructure.security.SecurityConfiguration;
import com.erp.features.tenancy.api.ActorTenantView;
import com.erp.features.tenancy.api.ActorTenants;
import com.erp.features.tenancy.domain.TenantStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

//SOLID: SRP — ESTA SUITE VERIFICA EL ENDPOINT /api/v1/identity/me Y CORS CONFIGURABLE.
@WebMvcTest(controllers = IdentityController.class, properties = {
        "AUTH_ISSUER_URI=https://issuer.example.test/",
        "AUTH_AUDIENCE=erp-api",
        "erp.cors.allowed-origins=http://localhost:5173"
})
@Import({SecurityConfiguration.class, SecurityAuthenticatedActor.class})
class IdentityControllerTest {
    private static final UUID ACTOR_ID = UUID.fromString("00000000-0000-4000-8000-000000000001");
    private static final UUID TENANT_ID = UUID.fromString("00000000-0000-4000-8000-000000000010");

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtDecoder jwtDecoder;

    @MockBean
    private ActorTenants actorTenants;

    @Test
    void rejectsUnauthenticatedRequests() throws Exception {
        mockMvc.perform(get("/api/v1/identity/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsAuthenticatedActorAndActiveTenants() throws Exception {
        when(actorTenants.listActiveTenants()).thenReturn(List.of(
                new ActorTenantView(TENANT_ID, TenantStatus.ACTIVE, List.of("crm:customers:read", "pos:sale:read"))));

        mockMvc.perform(get("/api/v1/identity/me")
                        .with(jwt().jwt(token -> token.subject(ACTOR_ID.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actorId").value(ACTOR_ID.toString()))
                .andExpect(jsonPath("$.tenants[0].id").value(TENANT_ID.toString()))
                .andExpect(jsonPath("$.tenants[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$.tenants[0].permissions[0]").value("crm:customers:read"));
    }

    @Test
    void allowsConfiguredCorsOriginPreflight() throws Exception {
        mockMvc.perform(options("/api/v1/identity/me")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization, X-Tenant-ID"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
