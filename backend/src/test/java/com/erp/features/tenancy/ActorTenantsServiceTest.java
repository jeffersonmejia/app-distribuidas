package com.erp.features.tenancy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.ActorTenantView;
import com.erp.features.tenancy.domain.MembershipStatus;
import com.erp.features.tenancy.domain.TenantStatus;
import com.erp.features.tenancy.infrastructure.ActorTenantsService;
import com.erp.features.tenancy.infrastructure.persistence.MembershipEntity;
import com.erp.features.tenancy.infrastructure.persistence.MembershipRepository;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import com.erp.features.tenancy.infrastructure.persistence.TenantEntity;
import com.erp.features.tenancy.infrastructure.persistence.TenantRepository;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.SimpleTransactionStatus;

//SOLID: SRP — ESTA SUITE VERIFICA EL DESCUBRIMIENTO DE TENANTS ACTIVOS DEL ACTOR AUTENTICADO.
class ActorTenantsServiceTest {
    private final AuthenticatedActor authenticatedActor = mock(AuthenticatedActor.class);
    private final MembershipRepository memberships = mock(MembershipRepository.class);
    private final TenantRepository tenants = mock(TenantRepository.class);
    private final PostgresTransactionContext postgresContext = mock(PostgresTransactionContext.class);
    private final PlatformTransactionManager txManager = new PlatformTransactionManager() {
        @Override public TransactionStatus getTransaction(TransactionDefinition definition) {
            return new SimpleTransactionStatus();
        }
        @Override public void commit(TransactionStatus status) { }
        @Override public void rollback(TransactionStatus status) { }
    };
    private final ActorTenantsService service = new ActorTenantsService(
            authenticatedActor, memberships, tenants, postgresContext, txManager,
            mock(org.springframework.jdbc.core.JdbcTemplate.class));

    @Test
    void returnsOnlyActiveTenantsWithSortedPermissions() {
        UUID actorId = UUID.randomUUID();
        UUID activeTenantId = UUID.randomUUID();
        UUID suspendedTenantId = UUID.randomUUID();
        when(authenticatedActor.actorId()).thenReturn(new ActorId(actorId));

        MembershipEntity activeMember = MembershipEntity.newActive(
                UUID.randomUUID(), activeTenantId, actorId, actorId, Set.of("pos:sale:read", "crm:customers:read"));
        MembershipEntity suspendedMember = MembershipEntity.newActive(
                UUID.randomUUID(), suspendedTenantId, actorId, actorId, Set.of("crm:customers:read"));
        when(memberships.findByActorIdAndStatusOrderByTenantIdAsc(actorId, MembershipStatus.ACTIVE))
                .thenReturn(List.of(activeMember, suspendedMember));

        TenantEntity activeTenant = mock(TenantEntity.class);
        when(activeTenant.getId()).thenReturn(activeTenantId);
        when(activeTenant.getStatus()).thenReturn(TenantStatus.ACTIVE);
        TenantEntity suspendedTenant = mock(TenantEntity.class);
        when(suspendedTenant.getId()).thenReturn(suspendedTenantId);
        when(suspendedTenant.getStatus()).thenReturn(TenantStatus.SUSPENDED);
        when(tenants.findAllById(List.of(activeTenantId, suspendedTenantId)))
                .thenReturn(List.of(activeTenant, suspendedTenant));

        List<ActorTenantView> result = service.listActiveTenants();
        assertEquals(1, result.size());
        assertEquals(activeTenantId, result.get(0).id());
        assertEquals(TenantStatus.ACTIVE, result.get(0).status());
        assertEquals(List.of("crm:customers:read", "pos:sale:read"), result.get(0).permissions());
        verify(postgresContext).setActor(actorId.toString());
        verify(postgresContext).setActorDiscovery(true);
    }

    @Test
    void returnsEmptyListWhenActorHasNoActiveMemberships() {
        UUID actorId = UUID.randomUUID();
        when(authenticatedActor.actorId()).thenReturn(new ActorId(actorId));
        when(memberships.findByActorIdAndStatusOrderByTenantIdAsc(actorId, MembershipStatus.ACTIVE))
                .thenReturn(List.of());

        assertTrue(service.listActiveTenants().isEmpty());
    }
}
