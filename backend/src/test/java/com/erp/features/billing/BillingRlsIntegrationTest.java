package com.erp.features.billing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

//SOLID: SRP — ESTA SUITE COMPRUEBA CON POSTGRESQL REAL QUE EL ALTA POR PAGO SOLO CREA EMPRESAS NUEVAS Y LIMPIAS.
@Testcontainers(disabledWithoutDocker = true)
class BillingRlsIntegrationTest {
    private static final String MIGRATOR_PASSWORD = "migration-test-only";
    private static final String RUNTIME_PASSWORD = "runtime-test-only";

    @Container
    private static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("erp")
            .withUsername("postgres")
            .withPassword("postgres-test-only");

    @BeforeAll
    static void migrate() throws Exception {
        try (Connection admin = DriverManager.getConnection(
                postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
                Statement sql = admin.createStatement()) {
            sql.execute("CREATE ROLE erp_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
            sql.execute("CREATE ROLE erp_migrator LOGIN PASSWORD '" + MIGRATOR_PASSWORD
                    + "' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
            sql.execute("CREATE ROLE erp_runtime_login LOGIN PASSWORD '" + RUNTIME_PASSWORD
                    + "' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS");
            sql.execute("GRANT erp_runtime TO erp_runtime_login");
            sql.execute("GRANT USAGE, CREATE ON SCHEMA public TO erp_migrator");
        }
        Flyway.configure()
                .dataSource(postgres.getJdbcUrl(), "erp_migrator", MIGRATOR_PASSWORD)
                .locations("classpath:db/migration")
                .load()
                .migrate();
    }

    @Test
    void plansAreSeededWithIncreasingPermissions() throws Exception {
        try (Connection runtime = runtime()) {
            assertEquals(List.of("BASICO:17", "PROFESIONAL:28", "EMPRESARIAL:34"), strings(runtime, """
                    SELECT plan.code || ':' || count(permission.permission_code)
                    FROM billing_plan plan JOIN billing_plan_permission permission ON permission.plan_code = plan.code
                    GROUP BY plan.code, plan.sort_order ORDER BY plan.sort_order
                    """));
        }
    }

    @Test
    void paidCheckoutProvisionsANewTenantOnlyForItsBuyer() throws Exception {
        UUID actor = UUID.randomUUID();
        UUID stranger = UUID.randomUUID();
        UUID checkout = UUID.randomUUID();
        UUID tenant = UUID.randomUUID();
        UUID membership = UUID.randomUUID();
        try (Connection runtime = runtime()) {
            runtime.setAutoCommit(false);
            set(runtime, "app.actor_id", actor.toString());
            update(runtime, "INSERT INTO billing_checkout (id, actor_id, plan_code, amount, currency, provider, status) "
                    + "VALUES (?, ?, 'BASICO', 19.00, 'USD', 'PAYPAL', 'CREATED')", checkout, actor);
            update(runtime, "UPDATE billing_checkout SET status = 'PAID', provider_capture_id = 'CAP-1', tenant_id = ?, "
                    + "paid_at = now() WHERE id = ?", tenant, checkout);
            runtime.commit();

            set(runtime, "app.actor_id", stranger.toString());
            assertEquals(0, count(runtime, "SELECT count(*) FROM billing_checkout"));
            runtime.rollback();

            set(runtime, "app.actor_id", actor.toString());
            set(runtime, "app.provisioning_tenant_id", tenant.toString());
            update(runtime, "INSERT INTO tenant (id, status, created_by, updated_by) VALUES (?, 'ACTIVE', ?, ?)",
                    tenant, actor, actor);
            update(runtime, "INSERT INTO tenant_profile (tenant_id, company_name, tax_id, contact_name, contact_email, "
                    + "contact_phone, address, city, country, created_by) VALUES (?, 'Mi Empresa', '1790012345001', "
                    + "'Ana', 'ana@empresa.ec', '0991234567', 'Av 1', 'Quito', 'EC', ?)", tenant, actor);
            update(runtime, "INSERT INTO tenant_membership (id, tenant_id, actor_id, status, created_by, updated_by) "
                    + "VALUES (?, ?, ?, 'ACTIVE', ?, ?)", membership, tenant, actor, actor, actor);
            update(runtime, "INSERT INTO tenant_membership_permission (tenant_id, membership_id, permission_code) "
                    + "SELECT ?, ?, permission_code FROM billing_plan_permission WHERE plan_code = 'BASICO'",
                    tenant, membership);
            set(runtime, "app.provisioning_tenant_id", "");
            update(runtime, "INSERT INTO billing_subscription (tenant_id, plan_code, checkout_id, status, started_at, "
                    + "current_period_end, created_by) VALUES (?, 'BASICO', ?, 'ACTIVE', now(), now() + interval "
                    + "'1 month', ?)", tenant, checkout, actor);
            assertEquals(1, update(runtime, "UPDATE billing_checkout SET status = 'COMPLETED', completed_at = now() "
                    + "WHERE id = ? AND status = 'PAID'", checkout));
            runtime.commit();

            set(runtime, "app.actor_id", actor.toString());
            set(runtime, "app.actor_discovery", "true");
            assertEquals(List.of("Mi Empresa"), strings(runtime, "SELECT company_name FROM tenant_profile"));
            assertEquals(17, count(runtime, "SELECT count(*) FROM tenant_membership_permission"));
            runtime.rollback();

            // Ni otra persona ni el mismo dueño pueden reutilizar el alta para entrar o ampliar permisos después.
            set(runtime, "app.actor_id", stranger.toString());
            set(runtime, "app.provisioning_tenant_id", tenant.toString());
            assertThrows(SQLException.class, () -> update(runtime, "INSERT INTO tenant_membership (id, tenant_id, "
                    + "actor_id, status, created_by, updated_by) VALUES (?, ?, ?, 'ACTIVE', ?, ?)",
                    UUID.randomUUID(), tenant, stranger, stranger, stranger));
            runtime.rollback();

            set(runtime, "app.actor_id", actor.toString());
            set(runtime, "app.provisioning_tenant_id", tenant.toString());
            assertThrows(SQLException.class, () -> update(runtime, "INSERT INTO tenant_membership_permission "
                    + "(tenant_id, membership_id, permission_code) VALUES (?, ?, 'marketing:campaigns:send')",
                    tenant, membership));
            runtime.rollback();

            UUID otherTenant = UUID.randomUUID();
            set(runtime, "app.actor_id", actor.toString());
            set(runtime, "app.provisioning_tenant_id", otherTenant.toString());
            update(runtime, "INSERT INTO tenant (id, status, created_by, updated_by) VALUES (?, 'ACTIVE', ?, ?)",
                    otherTenant, actor, actor);
            assertThrows(SQLException.class, () -> update(runtime, "INSERT INTO billing_subscription (tenant_id, "
                    + "plan_code, checkout_id, status, started_at, current_period_end, created_by) VALUES (?, 'BASICO', "
                    + "?, 'ACTIVE', now(), now() + interval '1 month', ?)", otherTenant, checkout, actor));
            runtime.rollback();
        }
    }

    @Test
    void tenantsCannotBeCreatedWithoutTheProvisioningContext() throws Exception {
        UUID actor = UUID.randomUUID();
        try (Connection runtime = runtime()) {
            runtime.setAutoCommit(false);
            set(runtime, "app.actor_id", actor.toString());
            assertThrows(SQLException.class, () -> update(runtime,
                    "INSERT INTO tenant (id, status, created_by, updated_by) VALUES (?, 'ACTIVE', ?, ?)",
                    UUID.randomUUID(), actor, actor));
            runtime.rollback();
        }
    }

    private static Connection runtime() throws SQLException {
        return DriverManager.getConnection(postgres.getJdbcUrl(), "erp_runtime_login", RUNTIME_PASSWORD);
    }

    private static void set(Connection connection, String key, String value) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("SELECT set_config(?, ?, true)")) {
            statement.setString(1, key);
            statement.setString(2, value);
            statement.execute();
        }
    }

    private static int update(Connection connection, String sql, Object... args) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int index = 0; index < args.length; index++) {
                statement.setObject(index + 1, args[index]);
            }
            return statement.executeUpdate();
        }
    }

    private static long count(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement(); ResultSet result = statement.executeQuery(sql)) {
            result.next();
            return result.getLong(1);
        }
    }

    private static List<String> strings(Connection connection, String sql) throws SQLException {
        List<String> values = new ArrayList<>();
        try (Statement statement = connection.createStatement(); ResultSet result = statement.executeQuery(sql)) {
            while (result.next()) {
                values.add(result.getString(1));
            }
        }
        return values;
    }
}
