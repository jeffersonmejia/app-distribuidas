package com.erp.features.tenancy.infrastructure;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.erp.features.identity.api.AuthenticatedActor;
import com.erp.features.tenancy.api.ActorTenantView;
import com.erp.features.tenancy.api.ActorTenants;
import com.erp.features.tenancy.domain.MembershipStatus;
import com.erp.features.tenancy.domain.TenantStatus;
import com.erp.features.tenancy.infrastructure.persistence.MembershipEntity;
import com.erp.features.tenancy.infrastructure.persistence.MembershipRepository;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import com.erp.features.tenancy.infrastructure.persistence.TenantEntity;
import com.erp.features.tenancy.infrastructure.persistence.TenantRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

//SOLID: SRP — ESTE SERVICIO CONSULTA LOS TENANTS ACTIVOS DEL ACTOR AUTENTICADO BAJO RLS.
@Service
public class ActorTenantsService implements ActorTenants {
    private final AuthenticatedActor authenticatedActor;
    private final MembershipRepository memberships;
    private final TenantRepository tenants;
    private final PostgresTransactionContext postgresContext;
    private final TransactionTemplate readOnlyTransaction;
    private final JdbcTemplate jdbc;

    public ActorTenantsService(
            AuthenticatedActor authenticatedActor,
            MembershipRepository memberships,
            TenantRepository tenants,
            PostgresTransactionContext postgresContext,
            PlatformTransactionManager transactionManager,
            JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.authenticatedActor = authenticatedActor;
        this.memberships = memberships;
        this.tenants = tenants;
        this.postgresContext = postgresContext;
        this.readOnlyTransaction = new TransactionTemplate(transactionManager);
        this.readOnlyTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.readOnlyTransaction.setReadOnly(true);
    }

    @Override
    public List<ActorTenantView> listActiveTenants() {
        UUID actorId = authenticatedActor.actorId().value();
        List<ActorTenantView> result = readOnlyTransaction.execute(status -> {
            postgresContext.setActor(actorId.toString());
            postgresContext.setActorDiscovery(true);
            List<MembershipEntity> activeMemberships =
                    memberships.findByActorIdAndStatusOrderByTenantIdAsc(actorId, MembershipStatus.ACTIVE);
            if (activeMemberships.isEmpty()) {
                return List.of();
            }
            List<UUID> tenantIds = activeMemberships.stream()
                    .map(MembershipEntity::getTenantId)
                    .toList();
            Map<UUID, TenantEntity> tenantsById = tenants.findAllById(tenantIds).stream()
                    .collect(Collectors.toMap(TenantEntity::getId, Function.identity()));
            Map<UUID, String> names = companyNames(tenantIds);
            return activeMemberships.stream()
                    .filter(membership -> {
                        TenantEntity tenant = tenantsById.get(membership.getTenantId());
                        return tenant != null && tenant.getStatus() == TenantStatus.ACTIVE;
                    })
                    .map(membership -> new ActorTenantView(
                            membership.getTenantId(),
                            tenantsById.get(membership.getTenantId()).getStatus(),
                            membership.getPermissionCodes().stream().sorted().toList(),
                            names.get(membership.getTenantId())))
                    .toList();
        });
        return result == null ? List.of() : result;
    }

    //SOLID: SRP — LEE LOS NOMBRES DE EMPRESA VISIBLES BAJO LA POLÍTICA DE DESCUBRIMIENTO DEL ACTOR.
    private Map<UUID, String> companyNames(List<UUID> tenantIds) {
        Map<UUID, String> names = new java.util.HashMap<>();
        String placeholders = String.join(", ", java.util.Collections.nCopies(tenantIds.size(), "?"));
        jdbc.query(
                "SELECT tenant_id, company_name FROM tenant_profile WHERE tenant_id IN (" + placeholders + ")",
                row -> {
                    names.put(row.getObject("tenant_id", UUID.class), row.getString("company_name"));
                },
                tenantIds.toArray());
        return names;
    }
}
