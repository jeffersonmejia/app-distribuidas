package com.erp.features.tenancy.infrastructure;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Set;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.CompanyProfile;
import com.erp.features.tenancy.api.DuplicateCompanyException;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionSynchronizationManager;

//SOLID: SRP — ESTA SUITE VERIFICA EL ALTA DE TENANTS, TRANSACCIONES DE ACTOR Y CONTEXTO POSTGRESQL.
class TenantProvisioningAndTransactionsTest {
    private static final TenantId TENANT = new TenantId(UUID.fromString("40000000-0000-4000-8000-000000000004"));
    private static final ActorId ACTOR = new ActorId(UUID.fromString("50000000-0000-4000-8000-000000000005"));
    private static final CompanyProfile PROFILE = new CompanyProfile(
            "Mi Empresa S.A.", "1790012345001", "Ana Pérez", "ana@empresa.ec",
            "0991234567", "Av. Amazonas 123", "Pichincha", "Quito", "EC", true);

    @Test
    void provisioningRequiresActiveTransactionAndValidArguments() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PostgresTransactionContext context = mock(PostgresTransactionContext.class);
        TenantProvisioningService service = new TenantProvisioningService(jdbc, context);

        TransactionSynchronizationManager.setActualTransactionActive(false);
        assertThrows(IllegalStateException.class,
                () -> service.provisionOwnedTenant(TENANT, ACTOR, PROFILE, Set.of("crm:read")));

        TransactionSynchronizationManager.setActualTransactionActive(true);
        try {
            assertThrows(IllegalArgumentException.class,
                    () -> service.provisionOwnedTenant(null, ACTOR, PROFILE, Set.of("crm:read")));
            assertThrows(IllegalArgumentException.class,
                    () -> service.provisionOwnedTenant(TENANT, null, PROFILE, Set.of("crm:read")));
            assertThrows(IllegalArgumentException.class,
                    () -> service.provisionOwnedTenant(TENANT, ACTOR, null, Set.of("crm:read")));
            assertThrows(IllegalArgumentException.class,
                    () -> service.provisionOwnedTenant(TENANT, ACTOR, PROFILE, Set.of()));
        } finally {
            TransactionSynchronizationManager.setActualTransactionActive(false);
        }
    }

    @Test
    void provisioningInsertsTenantProfileMembershipPermissionsAndResetsContext() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PostgresTransactionContext context = mock(PostgresTransactionContext.class);
        TenantProvisioningService service = new TenantProvisioningService(jdbc, context);

        TransactionSynchronizationManager.setActualTransactionActive(true);
        try {
            service.provisionOwnedTenant(TENANT, ACTOR, PROFILE, Set.of("pos:sale:read", "crm:customers:read"));
        } finally {
            TransactionSynchronizationManager.setActualTransactionActive(false);
        }

        InOrder order = inOrder(context, jdbc);
        order.verify(context).setActor(ACTOR.value().toString());
        order.verify(context).setTenantProvisioning(TENANT.value().toString());
        order.verify(jdbc).update(contains("INSERT INTO tenant "), eq(TENANT.value()), eq(ACTOR.value()), eq(ACTOR.value()));
        order.verify(jdbc).update(contains("INSERT INTO tenant_profile"),
                eq(TENANT.value()), eq(PROFILE.companyName()), eq(PROFILE.taxId()), eq(PROFILE.contactName()),
                eq(PROFILE.contactEmail()), eq(PROFILE.contactPhone()), eq(PROFILE.address()), eq(PROFILE.province()),
                eq(PROFILE.city()), eq(PROFILE.country()), eq(ACTOR.value()));
        order.verify(jdbc).update(contains("INSERT INTO tenant_membership "),
                any(UUID.class), eq(TENANT.value()), eq(ACTOR.value()), eq(ACTOR.value()), eq(ACTOR.value()));
        order.verify(jdbc).update(contains("INSERT INTO tenant_membership_permission"),
                eq(TENANT.value()), any(UUID.class), eq("crm:customers:read"));
        order.verify(jdbc).update(contains("INSERT INTO tenant_membership_permission"),
                eq(TENANT.value()), any(UUID.class), eq("pos:sale:read"));
        order.verify(context).setTenantProvisioning("");
    }

    @Test
    void provisioningTranslatesDuplicateTaxIdAndCompanyNameConstraints() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PostgresTransactionContext context = mock(PostgresTransactionContext.class);
        TenantProvisioningService service = new TenantProvisioningService(jdbc, context);

        when(jdbc.update(contains("INSERT INTO tenant_profile"),
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new DataIntegrityViolationException("duplicate key uq_tenant_profile_tax_id"))
                .thenThrow(new DataIntegrityViolationException("duplicate key uq_tenant_profile_company_name"));

        TransactionSynchronizationManager.setActualTransactionActive(true);
        try {
            DuplicateCompanyException taxErr = assertThrows(DuplicateCompanyException.class,
                    () -> service.provisionOwnedTenant(TENANT, ACTOR, PROFILE, Set.of("crm:read")));
            assertEquals("taxId", taxErr.field());

            DuplicateCompanyException nameErr = assertThrows(DuplicateCompanyException.class,
                    () -> service.provisionOwnedTenant(TENANT, ACTOR, PROFILE, Set.of("crm:read")));
            assertEquals("companyName", nameErr.field());
        } finally {
            TransactionSynchronizationManager.setActualTransactionActive(false);
        }
    }

    @Test
    void actorTransactionsSetsActorContextAndRunsOperation() {
        AuthenticatedActor authenticatedActor = mock(AuthenticatedActor.class);
        when(authenticatedActor.actorId()).thenReturn(ACTOR);
        PostgresTransactionContext context = mock(PostgresTransactionContext.class);
        ActorTransactionsService service = new ActorTransactionsService(
                authenticatedActor, context, new NoOpTransactionManager());

        String result = service.execute(actorId -> "ok:" + actorId.value());

        assertEquals("ok:" + ACTOR.value(), result);
        verify(context).setActor(ACTOR.value().toString());
    }

    @Test
    void postgresTransactionContextConfiguresProvisioningSetting() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PostgresTransactionContext context = new PostgresTransactionContext(jdbc);

        context.setTenantProvisioning(TENANT.value().toString());
        verify(jdbc).queryForObject(
                "select set_config('app.provisioning_tenant_id', ?, true)",
                String.class,
                TENANT.value().toString());
    }

    private static final class NoOpTransactionManager extends AbstractPlatformTransactionManager {
        @Override
        protected Object doGetTransaction() {
            return new Object();
        }

        @Override
        protected void doBegin(Object transaction, TransactionDefinition definition) {
        }

        @Override
        protected void doCommit(DefaultTransactionStatus status) {
        }

        @Override
        protected void doRollback(DefaultTransactionStatus status) {
        }
    }
}
