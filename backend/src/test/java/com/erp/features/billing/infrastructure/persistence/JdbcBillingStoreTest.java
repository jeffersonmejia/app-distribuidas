package com.erp.features.billing.infrastructure.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.erp.features.billing.domain.model.Checkout;
import com.erp.features.billing.domain.model.CheckoutStatus;
import com.erp.features.billing.domain.model.Plan;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.RowMapper;

//SOLID: SRP — ESTA SUITE VERIFICA LA PERSISTENCIA JDBC DE PLANES, CHECKOUTS Y SUSCRIPCIONES.
class JdbcBillingStoreTest {
    private static final UUID CHECKOUT_ID = UUID.fromString("10000000-0000-4000-8000-000000000010");
    private static final UUID ACTOR_ID = UUID.fromString("20000000-0000-4000-8000-000000000020");
    private static final UUID TENANT_ID = UUID.fromString("30000000-0000-4000-8000-000000000030");

    @Test
    void loadsPlansGroupingPermissionsForListFindActiveAndFind() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        JdbcBillingStore store = new JdbcBillingStore(jdbc);

        doAnswer(invocation -> {
            RowCallbackHandler handler = invocation.getArgument(1);
            ResultSet row1 = mockPlanRow("BASICO", "Básico", "desc", "19.00", 1, 1, 1, "crm:read");
            ResultSet row2 = mockPlanRow("BASICO", "Básico", "desc", "19.00", 1, 1, 1, "pos:read");
            handler.processRow(row1);
            handler.processRow(row2);
            return null;
        }).when(jdbc).query(anyString(), any(RowCallbackHandler.class), any(Object[].class));

        List<Plan> active = store.listActive();
        assertEquals(1, active.size());
        assertEquals("BASICO", active.getFirst().code());
        assertEquals(Set.of("crm:read", "pos:read"), active.getFirst().permissions());

        Optional<Plan> foundActive = store.findActive("BASICO");
        assertTrue(foundActive.isPresent());
        assertEquals(new BigDecimal("19.00"), foundActive.get().priceUsd());

        Optional<Plan> foundAny = store.find("BASICO");
        assertTrue(foundAny.isPresent());
    }

    @Test
    @SuppressWarnings("unchecked")
    void mapsCheckoutRowsForFindAndFindPaid() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        JdbcBillingStore store = new JdbcBillingStore(jdbc);

        ResultSet row = mock(ResultSet.class);
        when(row.getObject("id", UUID.class)).thenReturn(CHECKOUT_ID);
        when(row.getObject("actor_id", UUID.class)).thenReturn(ACTOR_ID);
        when(row.getString("plan_code")).thenReturn("BASICO");
        when(row.getBigDecimal("amount")).thenReturn(new BigDecimal("19.00"));
        when(row.getString("currency")).thenReturn("USD");
        when(row.getString("provider_order_id")).thenReturn("ORDER-1");
        when(row.getString("provider_capture_id")).thenReturn("CAP-1");
        when(row.getString("status")).thenReturn("PAID");
        when(row.getObject("tenant_id", UUID.class)).thenReturn(TENANT_ID);

        when(jdbc.query(anyString(), any(RowMapper.class), any(Object[].class))).thenAnswer(invocation -> {
            RowMapper<Checkout> mapper = invocation.getArgument(1);
            return List.of(mapper.mapRow(row, 0));
        });

        Checkout byId = store.find(CHECKOUT_ID).orElseThrow();
        assertEquals(CHECKOUT_ID, byId.id());
        assertEquals(ACTOR_ID, byId.actorId());
        assertEquals(CheckoutStatus.PAID, byId.status());
        assertEquals(TENANT_ID, byId.tenantId());

        Checkout paid = store.findPaid(ACTOR_ID).orElseThrow();
        assertEquals("CAP-1", paid.providerCaptureId());
    }

    @Test
    void executesCheckoutAndSubscriptionMutations() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        JdbcBillingStore store = new JdbcBillingStore(jdbc);
        Checkout checkout = new Checkout(
                CHECKOUT_ID, ACTOR_ID, "BASICO", new BigDecimal("19.00"), "USD",
                null, null, CheckoutStatus.CREATED, null);

        store.insert(checkout);
        verify(jdbc).update(contains("INSERT INTO billing_checkout"),
                eq(CHECKOUT_ID), eq(ACTOR_ID), eq("BASICO"), eq(new BigDecimal("19.00")), eq("USD"), eq("CREATED"));

        store.cancelOpen(ACTOR_ID);
        verify(jdbc).update(contains("SET status = 'CANCELLED'"), eq(ACTOR_ID));

        store.attachProviderOrder(CHECKOUT_ID, "ORDER-9");
        verify(jdbc).update(contains("SET provider_order_id = ?"), eq("ORDER-9"), eq(CHECKOUT_ID));

        when(jdbc.update(contains("SET status = 'PAID'"), eq("CAP-1"), eq(TENANT_ID), eq(CHECKOUT_ID)))
                .thenReturn(1, 0);
        assertTrue(store.markPaid(CHECKOUT_ID, "CAP-1", TENANT_ID));
        assertFalse(store.markPaid(CHECKOUT_ID, "CAP-1", TENANT_ID));

        when(jdbc.update(contains("SET status = 'COMPLETED'"), eq(CHECKOUT_ID))).thenReturn(1, 0);
        assertTrue(store.markCompleted(CHECKOUT_ID));
        assertFalse(store.markCompleted(CHECKOUT_ID));

        Instant start = Instant.parse("2026-12-21T00:00:00Z");
        Instant end = Instant.parse("2027-01-21T00:00:00Z");
        store.insertActive(TENANT_ID, "BASICO", CHECKOUT_ID, ACTOR_ID, start, end);
        verify(jdbc).update(contains("INSERT INTO billing_subscription"),
                eq(TENANT_ID), eq("BASICO"), eq(CHECKOUT_ID), eq(Timestamp.from(start)), eq(Timestamp.from(end)),
                eq(ACTOR_ID));
    }

    private static ResultSet mockPlanRow(
            String code, String name, String description, String price, int months, int maxUsers, int sortOrder,
            String permission) throws Exception {
        ResultSet rs = mock(ResultSet.class);
        when(rs.getString("code")).thenReturn(code);
        when(rs.getString("name")).thenReturn(name);
        when(rs.getString("description")).thenReturn(description);
        when(rs.getBigDecimal("price_usd")).thenReturn(new BigDecimal(price));
        when(rs.getInt("billing_period_months")).thenReturn(months);
        when(rs.getInt("max_users")).thenReturn(maxUsers);
        when(rs.getInt("sort_order")).thenReturn(sortOrder);
        when(rs.getString("permission_code")).thenReturn(permission);
        return rs;
    }
}
