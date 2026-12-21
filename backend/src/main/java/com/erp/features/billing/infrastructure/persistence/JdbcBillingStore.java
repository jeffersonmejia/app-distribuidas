package com.erp.features.billing.infrastructure.persistence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.erp.features.billing.application.port.out.CheckoutStore;
import com.erp.features.billing.application.port.out.PlanStore;
import com.erp.features.billing.application.port.out.SubscriptionStore;
import com.erp.features.billing.domain.model.Checkout;
import com.erp.features.billing.domain.model.CheckoutStatus;
import com.erp.features.billing.domain.model.Plan;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

//SOLID: SRP — ESTE ADAPTADOR PERSISTE PLANES, CHECKOUTS Y SUSCRIPCIONES CON SQL EXPLÍCITO BAJO RLS.
@Repository
public class JdbcBillingStore implements PlanStore, CheckoutStore, SubscriptionStore {
    private static final String CHECKOUT_COLUMNS = """
            id, actor_id, plan_code, amount, currency, provider_order_id, provider_capture_id, status, tenant_id
            """;
    private final JdbcTemplate jdbc;

    public JdbcBillingStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Plan> listActive() {
        return loadPlans("WHERE plan.active", new Object[0]);
    }

    @Override
    public Optional<Plan> findActive(String code) {
        return loadPlans("WHERE plan.active AND plan.code = ?", new Object[] {code}).stream().findFirst();
    }

    @Override
    public Optional<Plan> find(String code) {
        return loadPlans("WHERE plan.code = ?", new Object[] {code}).stream().findFirst();
    }

    private List<Plan> loadPlans(String where, Object[] args) {
        Map<String, Object[]> rows = new LinkedHashMap<>();
        Map<String, Set<String>> permissions = new HashMap<>();
        jdbc.query("""
                SELECT plan.code, plan.name, plan.description, plan.price_usd, plan.billing_period_months,
                       plan.max_users, plan.sort_order, permission.permission_code
                FROM billing_plan plan
                JOIN billing_plan_permission permission ON permission.plan_code = plan.code
                """ + where + " ORDER BY plan.sort_order, permission.permission_code", row -> {
                    String code = row.getString("code");
                    rows.putIfAbsent(code, new Object[] {
                            row.getString("name"), row.getString("description"), row.getBigDecimal("price_usd"),
                            row.getInt("billing_period_months"), row.getInt("max_users"), row.getInt("sort_order")});
                    permissions.computeIfAbsent(code, key -> new HashSet<>()).add(row.getString("permission_code"));
                }, args);
        return rows.entrySet().stream().map(entry -> {
            Object[] value = entry.getValue();
            return new Plan(entry.getKey(), (String) value[0], (String) value[1], (java.math.BigDecimal) value[2],
                    (Integer) value[3], (Integer) value[4], (Integer) value[5], permissions.get(entry.getKey()));
        }).toList();
    }

    @Override
    public void insert(Checkout checkout) {
        jdbc.update("""
                INSERT INTO billing_checkout (id, actor_id, plan_code, amount, currency, provider, status)
                VALUES (?, ?, ?, ?, ?, 'PAYPAL', ?)
                """, checkout.id(), checkout.actorId(), checkout.planCode(), checkout.amount(), checkout.currency(),
                checkout.status().name());
    }

    @Override
    public Optional<Checkout> find(UUID id) {
        return jdbc.query("SELECT " + CHECKOUT_COLUMNS + " FROM billing_checkout WHERE id = ?",
                JdbcBillingStore::checkout, id).stream().findFirst();
    }

    @Override
    public Optional<Checkout> findPaid(UUID actorId) {
        return jdbc.query("SELECT " + CHECKOUT_COLUMNS + " FROM billing_checkout WHERE actor_id = ? AND status = 'PAID'",
                JdbcBillingStore::checkout, actorId).stream().findFirst();
    }

    @Override
    public void cancelOpen(UUID actorId) {
        jdbc.update("""
                UPDATE billing_checkout SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
                WHERE actor_id = ? AND status = 'CREATED'
                """, actorId);
    }

    @Override
    public void attachProviderOrder(UUID id, String providerOrderId) {
        jdbc.update("""
                UPDATE billing_checkout SET provider_order_id = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND status = 'CREATED'
                """, providerOrderId, id);
    }

    @Override
    public boolean markPaid(UUID id, String providerCaptureId, UUID reservedTenantId) {
        return jdbc.update("""
                UPDATE billing_checkout
                SET status = 'PAID', provider_capture_id = ?, tenant_id = ?, paid_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND status = 'CREATED'
                """, providerCaptureId, reservedTenantId, id) == 1;
    }

    @Override
    public boolean markCompleted(UUID id) {
        return jdbc.update("""
                UPDATE billing_checkout SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND status = 'PAID'
                """, id) == 1;
    }

    @Override
    public void insertActive(
            UUID tenantId, String planCode, UUID checkoutId, UUID createdBy, Instant startedAt, Instant periodEnd) {
        jdbc.update("""
                INSERT INTO billing_subscription (tenant_id, plan_code, checkout_id, status, started_at,
                                                  current_period_end, created_by)
                VALUES (?, ?, ?, 'ACTIVE', ?, ?, ?)
                """, tenantId, planCode, checkoutId, Timestamp.from(startedAt), Timestamp.from(periodEnd), createdBy);
    }

    private static Checkout checkout(ResultSet row, int index) throws SQLException {
        return new Checkout(
                row.getObject("id", UUID.class),
                row.getObject("actor_id", UUID.class),
                row.getString("plan_code"),
                row.getBigDecimal("amount"),
                row.getString("currency"),
                row.getString("provider_order_id"),
                row.getString("provider_capture_id"),
                CheckoutStatus.valueOf(row.getString("status")),
                row.getObject("tenant_id", UUID.class));
    }
}
