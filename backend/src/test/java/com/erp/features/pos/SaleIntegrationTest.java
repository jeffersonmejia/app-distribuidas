package com.erp.features.pos;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.inventory.api.InventoryMovements;
import com.erp.features.pos.api.SaleException;
import com.erp.features.pos.api.Sales;
import com.erp.features.pos.application.SaleStore;
import com.erp.features.tenancy.api.TenantId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

//SOLID: SRP — ESTA SUITE VERIFICA VENTAS E INVENTARIO EN UNA TRANSACCIÓN REAL.
@SpringBootTest(properties = {"AUTH_ISSUER_URI=https://issuer.example.test/", "AUTH_AUDIENCE=erp-api"})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class SaleIntegrationTest {
    private static final UUID ACTOR = UUID.fromString("aa000000-0000-4000-8000-000000000001");
    private static final UUID READER = UUID.fromString("bb000000-0000-4000-8000-000000000002");
    private static final TenantId A = new TenantId(UUID.fromString("cc000000-0000-4000-8000-000000000003"));
    private static final TenantId B = new TenantId(UUID.fromString("dd000000-0000-4000-8000-000000000004"));
    @Container static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withInitScript("db/tenancy-test-roles.sql");
    @Autowired Sales sales;
    @Autowired InventoryMovements inventory;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    @MockBean AuthenticatedActor actor;
    @MockBean JwtDecoder decoder;
    @SpyBean SaleStore store;
    private final UUID product = UUID.randomUUID();
    private final UUID productB = UUID.randomUUID();

    @DynamicPropertySource static void properties(DynamicPropertyRegistry p) {
        p.add("spring.datasource.url", postgres::getJdbcUrl);
        p.add("spring.datasource.username", () -> "erp_runtime_login");
        p.add("spring.datasource.password", () -> "runtime-test-only");
        p.add("spring.flyway.url", postgres::getJdbcUrl);
        p.add("spring.flyway.user", () -> "erp_migrator");
        p.add("spring.flyway.password", () -> "migration-test-only");
    }
    @BeforeEach void provision() throws Exception {
        when(actor.actorId()).thenReturn(new ActorId(ACTOR));
        try (Connection db = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
            for (TenantId tenant : List.of(A, B)) {
                execute(db, "insert into tenant(id,status,created_by,updated_by) values (?,'ACTIVE',?,?) on conflict do nothing",
                        tenant.value(), ACTOR, ACTOR);
                for (UUID user : List.of(ACTOR, READER)) {
                    UUID member = UUID.nameUUIDFromBytes((tenant.value().toString() + user).getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    execute(db, "insert into tenant_membership(id,tenant_id,actor_id,status,created_by,updated_by) values (?,?,?,'ACTIVE',?,?) on conflict do nothing",
                            member, tenant.value(), user, ACTOR, ACTOR);
                    for (String permission : user.equals(ACTOR) ? List.of("read", "receive", "issue") : List.of("read")) {
                        execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?) on conflict do nothing",
                                tenant.value(), member, "inventory:stock:" + permission);
                    }
                    if (user.equals(ACTOR)) {
                        execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?) on conflict do nothing",
                                tenant.value(), member, "inventory:catalog:read");
                        execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?) on conflict do nothing",
                                tenant.value(), member, "accounting:entry:create");
                        execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?) on conflict do nothing",
                                tenant.value(), member, "pos:sale:read");
                    }
                }
            }
            seedProduct(db, A, product, "4.10");
            seedProduct(db, B, productB, "4.10");
        }
    }

    @Test void persistedSalesAreListedAndReadThroughTenantApi() throws Exception {
        receive(A, product, "5");
        UUID saleId = UUID.randomUUID();
        String path = "/api/v1/pos/sales";
        // SEC-001-H2: incluso si el cliente intenta enviar unitPrice/taxAmount manipulados, el backend los ignora.
        String body = "{\"saleId\":\"" + saleId + "\",\"lines\":[{\"productId\":\"" + product
                + "\",\"unit\":\"unit\",\"quantity\":\"2\",\"unitPrice\":\"0.01\",\"taxAmount\":\"0.00\"}]}";
        mvc.perform(post(path).with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", A.value()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.saleId").value(saleId.toString()))
                .andExpect(jsonPath("$.lines[0].unitPrice").value("4.10"))
                .andExpect(jsonPath("$.lines[0].netAmount").value("8.20"))
                .andExpect(jsonPath("$.lines[0].taxAmount").value("1.23"));
        mvc.perform(get(path).with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", A.value()).param("search", saleId.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].saleId").value(saleId.toString()));
        mvc.perform(get(path + "/" + saleId).with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", A.value()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.lines.length()").value(1));
        mvc.perform(get(path).with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", A.value()).param("page", "2147483647"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }
    @Test void successRetryConflictAndTenantIsolation() {
        receive(A, product, "10"); receive(B, productB, "10");
        UUID id = UUID.randomUUID();
        Sales.Command commandA = command(id, product, "2");
        Sales.Command commandB = command(id, productB, "2");
        Sales.Sale first = sales.register(A, commandA);
        assertEquals(first, sales.register(A, commandA));
        assertEquals(new BigDecimal("4.10"), first.lines().get(0).unitPrice());
        assertEquals(new BigDecimal("8.20"), first.lines().get(0).netAmount());
        assertEquals(new BigDecimal("1.23"), first.lines().get(0).taxAmount());
        assertEquals(0, new BigDecimal("8").compareTo(inventory.availability(A, product).onHand()));
        assertEquals(SaleException.Code.IDEMPOTENCY_CONFLICT, assertThrows(SaleException.class,
                () -> sales.register(A, command(id, product, "3"))).code());
        assertEquals(0, new BigDecimal("8").compareTo(inventory.availability(A, product).onHand()));
        assertNotEquals(first.movementId(), sales.register(B, commandB).movementId());
        assertEquals(0, new BigDecimal("8").compareTo(inventory.availability(B, productB).onHand()));
    }
    @Test void insufficientStockAndPermissionAreRejected() {
        receive(A, product, "1");
        UUID id = UUID.randomUUID();
        SaleException insufficient = assertThrows(SaleException.class,
                () -> sales.register(A, command(id, product, "2")));
        assertEquals(SaleException.Code.INSUFFICIENT_AVAILABILITY, insufficient.code());
        assertNull(insufficient.getCause());
        assertEquals(0, new BigDecimal("1").compareTo(inventory.availability(A, product).onHand()));
        when(actor.actorId()).thenReturn(new ActorId(READER));
        assertThrows(AccessDeniedException.class, () -> sales.register(A, command(id, product, "1")));
    }
    @Test void concurrentRetriesCreateOneSaleAndOneMovement() throws Exception {
        receive(A, product, "5");
        Sales.Command command = command(UUID.randomUUID(), product, "2");
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> { start.await(); return sales.register(A, command); });
            var second = executor.submit(() -> { start.await(); return sales.register(A, command); });
            start.countDown();
            assertEquals(first.get(30, TimeUnit.SECONDS), second.get(30, TimeUnit.SECONDS));
        }
        assertEquals(0, new BigDecimal("3").compareTo(inventory.availability(A, product).onHand()));
    }
    @Test void retryPreservesQuantityRepresentationAfterDatabaseRoundTrip() {
        receive(A, product, "200");
        Sales.Command command = command(UUID.randomUUID(), product, "100.00");
        Sales.Sale first = sales.register(A, command);
        assertEquals(first, sales.register(A, command));
    }
    @Test void rowSecurityFailsClosedWithoutTenantContext() throws Exception {
        receive(A, product, "5");
        sales.register(A, command(UUID.randomUUID(), product, "2"));
        try (Connection runtime = DriverManager.getConnection(postgres.getJdbcUrl(), "erp_runtime_login", "runtime-test-only");
             PreparedStatement query = runtime.prepareStatement("select count(*) from pos_sale")) {
            try (var rows = query.executeQuery()) { rows.next(); assertEquals(0, rows.getInt(1)); }
        }
    }
    @Test void failureAfterSalePersistenceRollsBackSaleAndInventory() {
        receive(A, product, "5");
        UUID saleId = UUID.randomUUID();
        doAnswer(invocation -> { invocation.callRealMethod(); throw new IllegalStateException("rollback"); })
                .when(store).save(any(), any(), any(), any());
        var failure = assertThrows(org.springframework.dao.InvalidDataAccessApiUsageException.class,
                () -> sales.register(A, command(saleId, product, "2")));
        assertInstanceOf(IllegalStateException.class, failure.getCause());
        assertEquals(0, new BigDecimal("5").compareTo(inventory.availability(A, product).onHand()));
        try (Connection db = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
             PreparedStatement q = db.prepareStatement("select count(*) from pos_sale where tenant_id=? and sale_id=?")) {
            q.setObject(1, A.value()); q.setObject(2, saleId);
            try (var rows = q.executeQuery()) { rows.next(); assertEquals(0, rows.getInt(1)); }
        } catch (java.sql.SQLException exception) { throw new AssertionError(exception); }
        reset(store);
        assertEquals(saleId, sales.register(A, command(saleId, product, "2")).saleId());
        assertEquals(0, new BigDecimal("3").compareTo(inventory.availability(A, product).onHand()));
    }
    @Test void monthlySalesMetricsSumsMoreThanFiveSalesExcludingOtherMonthsAndTenants() throws Exception {
        TenantId tenantC = new TenantId(UUID.randomUUID());
        TenantId tenantD = new TenantId(UUID.randomUUID());
        UUID prodC = UUID.randomUUID();
        UUID prodD = UUID.randomUUID();
        try (Connection db = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
            for (TenantId tenant : List.of(tenantC, tenantD)) {
                execute(db, "insert into tenant(id,status,created_by,updated_by) values (?,'ACTIVE',?,?)", tenant.value(), ACTOR, ACTOR);
                UUID member = UUID.randomUUID();
                execute(db, "insert into tenant_membership(id,tenant_id,actor_id,status,created_by,updated_by) values (?,?,?,'ACTIVE',?,?)",
                        member, tenant.value(), ACTOR, ACTOR, ACTOR);
                for (String perm : List.of("inventory:stock:read", "inventory:stock:receive", "inventory:stock:issue",
                        "inventory:catalog:read", "accounting:entry:create", "pos:sale:read")) {
                    execute(db, "insert into tenant_membership_permission(tenant_id,membership_id,permission_code) values (?,?,?)",
                            tenant.value(), member, perm);
                }
            }
            seedProduct(db, tenantC, prodC, "10.00");
            seedProduct(db, tenantD, prodD, "10.00");
        }

        receive(tenantC, prodC, "20");
        receive(tenantD, prodD, "5");
        UUID firstSaleId = null;
        for (int i = 0; i < 7; i++) {
            UUID id = UUID.randomUUID();
            if (firstSaleId == null) { firstSaleId = id; }
            sales.register(tenantC, command(id, prodC, "1"));
        }
        UUID previousMonthSaleId = UUID.randomUUID();
        sales.register(tenantC, command(previousMonthSaleId, prodC, "1"));
        try (Connection db = DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
            execute(db, "update pos_sale set created_at = now() - interval '2 months' where tenant_id = ? and sale_id = ?",
                    tenantC.value(), previousMonthSaleId);
        }
        sales.register(tenantD, command(UUID.randomUUID(), prodD, "1"));

        mvc.perform(get("/api/v1/pos/sales/metrics").with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", tenantC.value()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.salesCountThisMonth").value(7))
                .andExpect(jsonPath("$.totalAmountThisMonth").value("80.50"));

        mvc.perform(get("/api/v1/pos/sales/metrics").with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", tenantD.value()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.salesCountThisMonth").value(1))
                .andExpect(jsonPath("$.totalAmountThisMonth").value("11.50"));

        mvc.perform(get("/api/v1/pos/sales/" + firstSaleId).with(jwt().jwt(token -> token.subject(ACTOR.toString())))
                        .header("X-Tenant-ID", tenantC.value()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.saleId").value(firstSaleId.toString()));
    }
    private void receive(TenantId tenant, UUID productId, String amount) {
        inventory.receive(tenant, new InventoryMovements.StockCommand(UUID.randomUUID().toString(), "test",
                List.of(new InventoryMovements.Line(productId, "unit", new BigDecimal(amount)))));
    }
    private Sales.Command command(UUID id, UUID productId, String quantity) {
        return new Sales.Command(id, List.of(new Sales.Line(productId, "unit", new BigDecimal(quantity))));
    }
    private static void seedProduct(Connection db, TenantId tenant, UUID productId, String sellingPrice) throws java.sql.SQLException {
        execute(db, """
                insert into inventory_product
                    (id, tenant_id, name, sku, category, unit, purchase_price, selling_price, min_stock,
                     created_at, created_by, updated_at, updated_by)
                values (?, ?, 'Producto POS', ?, 'Materiales', 'unit', 2.00, ?, 1, now(), ?, now(), ?)
                on conflict do nothing
                """, productId, tenant.value(), "SKU-" + productId.toString().substring(0, 8),
                new BigDecimal(sellingPrice), ACTOR, ACTOR);
    }
    private static void execute(Connection db, String query, Object... parameters) throws java.sql.SQLException {
        try (PreparedStatement q = db.prepareStatement(query)) {
            for (int index = 0; index < parameters.length; index++) { q.setObject(index + 1, parameters[index]); }
            q.executeUpdate();
        }
    }
}
