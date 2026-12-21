package com.erp;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.util.List;
import java.util.UUID;
import com.erp.features.marketing.application.port.out.CampaignMailer;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

//SOLID: SRP — ESTA SUITE E2E VERIFICA DE PUNTA A PUNTA TODOS LOS MÓDULOS DEL BACKEND CON POSTGRESQL, FLYWAY, ACID Y RLS.
@SpringBootTest(properties = {
        "AUTH_ISSUER_URI=https://issuer.example.test/",
        "AUTH_AUDIENCE=erp-api",
        "marketing.mail.daily-limit=5"
})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ErpFullEndToEndIntegrationTest {
    private static final UUID TENANT_A = UUID.fromString("10100000-0000-4000-8000-000000000001");
    private static final UUID TENANT_B = UUID.fromString("20200000-0000-4000-8000-000000000002");
    private static final UUID ACTOR = UUID.fromString("30300000-0000-4000-8000-000000000003");

    private static final List<String> ALL_PERMISSIONS = List.of(
            "crm:customers:create", "crm:customers:read", "crm:customers:update",
            "crm:customers:status", "crm:customers:archive", "crm:customers:restore",
            "inventory:catalog:manage", "inventory:catalog:read",
            "inventory:stock:read", "inventory:stock:receive", "inventory:stock:issue",
            "pos:sale:read",
            "accounting:entry:create", "accounting:entry:read", "accounting:entry:reverse",
            "projects:projects:read", "projects:projects:create", "projects:projects:update",
            "projects:tasks:read", "projects:tasks:create", "projects:tasks:update",
            "marketing:campaigns:read", "marketing:campaigns:manage", "marketing:campaigns:send",
            "marketing:templates:read", "marketing:templates:manage", "marketing:consents:manage"
    );

    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withInitScript("db/tenancy-test-roles.sql");

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @MockitoBean JwtDecoder decoder;
    @MockitoBean CampaignMailer mailer;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", () -> "erp_runtime_login");
        registry.add("spring.datasource.password", () -> "runtime-test-only");
        registry.add("spring.flyway.url", postgres::getJdbcUrl);
        registry.add("spring.flyway.user", () -> "erp_migrator");
        registry.add("spring.flyway.password", () -> "migration-test-only");
    }

    @BeforeEach
    void seedTenantsAndPermissions() throws Exception {
        try (Connection db = DriverManager.getConnection(
                postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
            for (UUID tenant : List.of(TENANT_A, TENANT_B)) {
                execute(db, "insert into tenant(id,status,created_by,updated_by) values (?,'ACTIVE',?,?) on conflict do nothing",
                        tenant, ACTOR, ACTOR);
                UUID member = UUID.nameUUIDFromBytes((tenant + ":" + ACTOR).getBytes(java.nio.charset.StandardCharsets.UTF_8));
                execute(db, "insert into tenant_membership(id,tenant_id,actor_id,status,created_by,updated_by) values (?,?,?,'ACTIVE',?,?) on conflict do nothing",
                        member, tenant, ACTOR, ACTOR, ACTOR);
                for (String perm : ALL_PERMISSIONS) {
                    execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?) on conflict do nothing",
                            tenant, member, perm);
                }
            }
        }
    }

    @Test
    void fullErpLifecycleAcrossAllModulesWithAcidAndTenantIsolation() throws Exception {
        // 1. Seguridad: sin JWT debe rechazar con 401
        mvc.perform(get("/api/v1/identity/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/crm/customers").header("X-Tenant-ID", TENANT_A)).andExpect(status().isUnauthorized());

        // 2. Identidad y descubrimiento de tenants
        mvc.perform(get("/api/v1/identity/me").with(jwt().jwt(token -> token.subject(ACTOR.toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actorId").value(ACTOR.toString()));

        // 3. CRM: Create -> Read -> Update -> Status -> Archive -> Restore + Aislamiento Tenant B
        String customerBody = "{\"fullName\":\"Cliente E2E Backend\",\"cedula\":\"1710034065\",\"email\":\"e2e@erp.test\",\"phone\":\"0998123456\"}";
        String customerId = id(authed(post("/api/v1/crm/customers"), TENANT_A)
                .contentType(MediaType.APPLICATION_JSON).content(customerBody));
        mvc.perform(authed(get("/api/v1/crm/customers/" + customerId), TENANT_A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Cliente E2E Backend"));
        mvc.perform(authed(patch("/api/v1/crm/customers/" + customerId), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Cliente E2E Actualizado\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Cliente E2E Actualizado"));
        mvc.perform(authed(patch("/api/v1/crm/customers/" + customerId + "/status"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        mvc.perform(authed(patch("/api/v1/crm/customers/" + customerId + "/status"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk());
        mvc.perform(authed(delete("/api/v1/crm/customers/" + customerId), TENANT_A))
                .andExpect(status().isNoContent());
        mvc.perform(authed(post("/api/v1/crm/customers/" + customerId + "/restore"), TENANT_A))
                .andExpect(status().isOk());
        // Tenant B no puede ver el cliente de Tenant A
        mvc.perform(authed(get("/api/v1/crm/customers/" + customerId), TENANT_B))
                .andExpect(status().isNotFound());

        // 4. Inventory: Create producto con stock inicial atómico + disponibilidad
        String productBody = """
                {
                  "name": "Taladro Industrial E2E",
                  "sku": "E2E-BACK-001",
                  "category": "Herramientas",
                  "description": "Prueba E2E backend",
                  "unit": "unidad",
                  "purchasePrice": "15.00",
                  "sellingPrice": "20.00",
                  "minStock": "5",
                  "initialStock": "20"
                }
                """;
        String productId = id(authed(post("/api/v1/inventory/products"), TENANT_A)
                .contentType(MediaType.APPLICATION_JSON).content(productBody));
        mvc.perform(authed(get("/api/v1/inventory/products/" + productId + "/availability"), TENANT_A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onHand").value(20))
                .andExpect(jsonPath("$.available").value(20));

        // 5. POS -> Inventory -> Accounting (Transacción ACID compuesta)
        UUID saleId = UUID.randomUUID();
        String saleBody = "{\"saleId\":\"" + saleId + "\",\"lines\":[{\"productId\":\"" + productId
                + "\",\"unit\":\"unidad\",\"quantity\":\"3\",\"unitPrice\":\"0.01\",\"taxAmount\":\"0.00\"}]}";
        mvc.perform(authed(post("/api/v1/pos/sales"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content(saleBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.saleId").value(saleId.toString()))
                .andExpect(jsonPath("$.lines[0].unitPrice").value("20.00"))
                .andExpect(jsonPath("$.lines[0].netAmount").value("60.00"))
                .andExpect(jsonPath("$.lines[0].taxAmount").value("9.00"));

        // Verifica descuento atómico de stock (20 - 3 = 17)
        mvc.perform(authed(get("/api/v1/inventory/products/" + productId + "/availability"), TENANT_A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.onHand").value(17))
                .andExpect(jsonPath("$.available").value(17));

        // 6. Accounting: verifica asiento balanceado generado automáticamente por la venta
        mvc.perform(authed(get("/api/v1/accounting/entries"), TENANT_A).param("search", saleId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].saleId").value(saleId.toString()));
        mvc.perform(authed(get("/api/v1/accounting/entries/summary"), TENANT_A))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(1))
                .andExpect(jsonPath("$.totalDebit").value("69.00"))
                .andExpect(jsonPath("$.totalCredit").value("69.00"));

        // 7. Projects: Create proyecto -> Create tarea -> Update estado + Aislamiento Tenant B
        String projectId = id(authed(post("/api/v1/projects"), TENANT_A)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Proyecto E2E Backend\",\"description\":\"Seguimiento\",\"startDate\":\"2026-12-20\",\"endDate\":\"2026-12-30\"}"));
        String taskId = id(authed(post("/api/v1/projects/" + projectId + "/tasks"), TENANT_A)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Tarea E2E\",\"description\":\"Completar flujo\",\"priority\":\"HIGH\"}"));
        mvc.perform(authed(patch("/api/v1/projects/" + projectId + "/tasks/" + taskId + "/status"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        mvc.perform(authed(get("/api/v1/projects/" + projectId), TENANT_B))
                .andExpect(status().isNotFound());

        // 8. Marketing: Create plantilla -> Create campaña -> Asociar cliente -> Consentimiento -> Estados
        String campaignId = id(authed(post("/api/v1/marketing/campaigns"), TENANT_A)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Campaña E2E\",\"description\":\"Ciclo completo\",\"startDate\":\"2026-12-20\",\"endDate\":\"2026-12-31\"}"));
        mvc.perform(authed(put("/api/v1/marketing/campaigns/" + campaignId + "/contacts/" + customerId), TENANT_A))
                .andExpect(status().isNoContent());
        mvc.perform(authed(put("/api/v1/marketing/contacts/" + customerId + "/consent"), TENANT_A))
                .andExpect(status().isNoContent());
        mvc.perform(authed(patch("/api/v1/marketing/campaigns/" + campaignId + "/status"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"SCHEDULED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SCHEDULED"));
        mvc.perform(authed(patch("/api/v1/marketing/campaigns/" + campaignId + "/status"), TENANT_A)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CANCELLED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(authed(get("/api/v1/marketing/campaigns/" + campaignId), TENANT_B))
                .andExpect(status().isNotFound());
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder req, UUID tenant) {
        return req.with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                .header("X-Tenant-ID", tenant.toString());
    }

    private String id(MockHttpServletRequestBuilder req) throws Exception {
        String response = mvc.perform(req).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("id").asText();
    }

    private static void execute(Connection db, String sql, Object... args) throws Exception {
        try (PreparedStatement stmt = db.prepareStatement(sql)) {
            for (int i = 0; i < args.length; i++) {
                stmt.setObject(i + 1, args[i]);
            }
            stmt.executeUpdate();
        }
    }
}
