package com.erp.features.tenancy;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.erp.features.identity.infrastructure.security.SecurityAuthenticatedActor;
import com.erp.features.identity.infrastructure.security.SecurityConfiguration;
import com.erp.features.tenancy.infrastructure.OnboardingService;
import com.erp.features.tenancy.presentation.controller.OnboardingController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

//SOLID: SRP — ESTA SUITE VERIFICA LOS ENDPOINTS DE ONBOARDING PAYPAL SANDBOX Y APROBACIÓN ADMIN.
@WebMvcTest(controllers = OnboardingController.class, properties = {
        "AUTH_ISSUER_URI=https://issuer.example.test/",
        "AUTH_AUDIENCE=erp-api"
})
@Import({SecurityConfiguration.class, SecurityAuthenticatedActor.class})
class OnboardingControllerTest {
    private static final UUID ACTOR_ID = UUID.fromString("00000000-0000-4000-8000-000000000001");
    private static final UUID TENANT_ID = UUID.fromString("00000000-0000-4000-8000-000000000010");

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtDecoder jwtDecoder;

    @MockBean
    private OnboardingService onboardingService;

    @Test
    void listsThreeSantoDomingoPlansForAuthenticatedUser() throws Exception {
        when(onboardingService.listPlans()).thenReturn(List.of(
                new OnboardingService.PlanView("EMPRENDEDOR", "Plan Emprendedor", "Desc", "19.00", "2.85", "21.85", false, List.of("CRM")),
                new OnboardingService.PlanView("PYME", "Plan PYME Crecimiento", "Desc", "39.00", "5.85", "44.85", true, List.of("ERP")),
                new OnboardingService.PlanView("EMPRESARIAL", "Plan Empresarial Santo Domingo", "Desc", "79.00", "11.85", "90.85", false, List.of("Full"))
        ));

        mockMvc.perform(get("/api/v1/onboarding/plans")
                        .with(jwt().jwt(t -> t.subject(ACTOR_ID.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[1].code").value("PYME"))
                .andExpect(jsonPath("$[1].total").value("44.85"));
    }

    @Test
    void submitsRegistrationAndReturnsInvoiceWithUpdatedSandboxBalance() throws Exception {
        UUID reqId = UUID.randomUUID();
        when(onboardingService.submitRegistration(any())).thenReturn(new OnboardingService.OnboardingRequestView(
                reqId, ACTOR_ID, "nuevo@empresa.ec", "Ferretería Tsáchila", "Comercial Tsáchila S.A.S.",
                "2390012345001", "0991234567", "Santo Domingo de los Colorados", "Av. Quito",
                "PYME", "Plan PYME Crecimiento", "39.00", "5.85", "44.85",
                "500.00", "455.15", "PAYPAL-ORDER-123", "sb-ge3h252241612@business.example.com",
                "FAC-SD-2026-ABC123", "PENDING_APPROVAL", null, null, null, Instant.now()));

        String body = """
                {
                  "applicantEmail": "nuevo@empresa.ec",
                  "organizationName": "Ferretería Tsáchila",
                  "legalName": "Comercial Tsáchila S.A.S.",
                  "ruc": "2390012345001",
                  "phone": "0991234567",
                  "city": "Santo Domingo de los Colorados",
                  "address": "Av. Quito",
                  "planCode": "PYME"
                }
                """;

        mockMvc.perform(post("/api/v1/onboarding/register")
                        .with(jwt().jwt(t -> t.subject(ACTOR_ID.toString())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sandboxBalanceAfter").value("455.15"))
                .andExpect(jsonPath("$.invoiceNumber").value("FAC-SD-2026-ABC123"))
                .andExpect(jsonPath("$.status").value("PENDING_APPROVAL"));
    }

    @Test
    void adminCanListAndApproveRequests() throws Exception {
        UUID reqId = UUID.randomUUID();
        UUID newTenant = UUID.randomUUID();
        when(onboardingService.approve(any(), any(), any())).thenReturn(new OnboardingService.OnboardingRequestView(
                reqId, ACTOR_ID, "nuevo@empresa.ec", "Ferretería Tsáchila", "Comercial Tsáchila S.A.S.",
                "2390012345001", "0991234567", "Santo Domingo de los Colorados", "Av. Quito",
                "PYME", "Plan PYME Crecimiento", "39.00", "5.85", "44.85",
                "500.00", "455.15", "PAYPAL-ORDER-123", "sb-ge3h252241612@business.example.com",
                "FAC-SD-2026-ABC123", "APPROVED", newTenant, Instant.now(), "OK", Instant.now()));

        mockMvc.perform(post("/api/v1/admin/onboarding/requests/" + reqId + "/approve")
                        .with(jwt().jwt(t -> t.subject(ACTOR_ID.toString())))
                        .header("X-Tenant-ID", TENANT_ID.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notes\":\"OK\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.provisionedTenantId").value(newTenant.toString()));
    }
}
