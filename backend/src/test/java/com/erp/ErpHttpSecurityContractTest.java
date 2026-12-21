package com.erp;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.erp.features.accounting.api.AccountingEntries;
import com.erp.features.accounting.presentation.AccountingController;
import com.erp.features.accounting.presentation.AccountingErrorHandler;
import com.erp.features.crm.api.CustomerPage;
import com.erp.features.crm.application.CustomerService;
import com.erp.features.crm.presentation.controller.CustomerController;
import com.erp.features.crm.presentation.controller.CustomerErrorHandler;
import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.identity.infrastructure.security.SecurityConfiguration;
import com.erp.features.identity.presentation.controller.IdentityController;
import com.erp.features.inventory.application.usecase.ProductCatalogService;
import com.erp.features.inventory.presentation.controller.InventoryErrorHandler;
import com.erp.features.inventory.presentation.controller.ProductController;
import com.erp.features.marketing.application.usecase.CampaignSendService;
import com.erp.features.marketing.application.usecase.CampaignService;
import com.erp.features.marketing.presentation.controller.CampaignController;
import com.erp.features.marketing.presentation.controller.MarketingErrorHandler;
import com.erp.features.pos.api.Sales;
import com.erp.features.pos.presentation.SalesController;
import com.erp.features.pos.presentation.SalesErrorHandler;
import com.erp.features.projects.application.usecase.ProjectService;
import com.erp.features.projects.presentation.controller.ProjectController;
import com.erp.features.projects.presentation.controller.ProjectsErrorHandler;
import com.erp.features.tenancy.api.ActorTenants;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

//SOLID: SRP — VERIFICA SIN DOCKER LA SEGURIDAD HTTP Y CONTRATOS REST DE TODOS LOS MÓDULOS DEL BACKEND.
@WebMvcTest(
        controllers = {
                IdentityController.class,
                CustomerController.class,
                ProductController.class,
                SalesController.class,
                AccountingController.class,
                ProjectController.class,
                CampaignController.class
        },
        properties = {
                "AUTH_ISSUER_URI=https://issuer.example.test/",
                "AUTH_AUDIENCE=erp-api"
        }
)
@Import({
        SecurityConfiguration.class,
        CustomerErrorHandler.class,
        InventoryErrorHandler.class,
        SalesErrorHandler.class,
        AccountingErrorHandler.class,
        ProjectsErrorHandler.class,
        MarketingErrorHandler.class
})
class ErpHttpSecurityContractTest {
    private static final UUID TENANT = UUID.fromString("11111111-1111-4111-8111-111111111111");
    private static final UUID ACTOR = UUID.fromString("22222222-2222-4222-8222-222222222222");

    @Autowired MockMvc mvc;
    @MockitoBean JwtDecoder decoder;
    @MockitoBean AuthenticatedActor authenticatedActor;
    @MockitoBean ActorTenants actorTenants;
    @MockitoBean CustomerService customerService;
    @MockitoBean ProductCatalogService productCatalogService;
    @MockitoBean Sales sales;
    @MockitoBean AccountingEntries accountingEntries;
    @MockitoBean ProjectService projectService;
    @MockitoBean CampaignService campaignService;
    @MockitoBean CampaignSendService campaignSendService;

    @Test
    void allProtectedModuleEndpointsRejectAnonymousRequestsWith401() throws Exception {
        for (String endpoint : List.of(
                "/api/v1/identity/me",
                "/api/v1/crm/customers",
                "/api/v1/inventory/products",
                "/api/v1/pos/sales",
                "/api/v1/accounting/entries",
                "/api/v1/projects",
                "/api/v1/marketing/campaigns"
        )) {
            mvc.perform(get(endpoint).header("X-Tenant-ID", TENANT))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void allModuleEndpointsRespondWithValidJwtAndRejectMalformedTenantHeader() throws Exception {
        when(authenticatedActor.actorId()).thenReturn(new ActorId(ACTOR));
        when(actorTenants.listActiveTenants()).thenReturn(List.of());
        when(customerService.list(any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new CustomerPage(List.of(), 0, 5, false));
        when(productCatalogService.metrics(any()))
                .thenReturn(new ProductCatalogService.ProductMetrics(0, 0, "0.00", Map.of()));
        when(sales.list(any(), any(), anyInt(), anyInt()))
                .thenReturn(new Sales.Page(List.of(), 0, 5, false));
        when(accountingEntries.summary(any()))
                .thenReturn(new AccountingEntries.Summary(0, BigDecimal.ZERO, BigDecimal.ZERO));
        when(projectService.list(any(), any(), anyBoolean(), anyInt(), anyInt()))
                .thenReturn(new com.erp.features.projects.application.dto.PageView<>(List.of(), 0, 5, false));
        when(campaignService.list(any(), any(), anyInt(), anyInt()))
                .thenReturn(new com.erp.features.marketing.application.dto.PageView<>(List.of(), 0, 5, false));

        mvc.perform(get("/api/v1/identity/me").with(jwt().jwt(t -> t.subject(ACTOR.toString()))))
                .andExpect(status().isOk());

        for (String endpoint : List.of(
                "/api/v1/crm/customers",
                "/api/v1/inventory/products/metrics",
                "/api/v1/pos/sales",
                "/api/v1/accounting/entries/summary",
                "/api/v1/projects",
                "/api/v1/marketing/campaigns"
        )) {
            mvc.perform(get(endpoint)
                            .with(jwt().jwt(t -> t.subject(ACTOR.toString())))
                            .header("X-Tenant-ID", TENANT))
                    .andExpect(status().isOk());

            mvc.perform(get(endpoint)
                            .with(jwt().jwt(t -> t.subject(ACTOR.toString())))
                            .header("X-Tenant-ID", "not-a-uuid"))
                    .andExpect(status().isBadRequest());
        }
    }
}
