package com.erp.features.tenancy.infrastructure;

import java.util.Set;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.tenancy.api.CompanyProfile;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.api.TenantProvisioning;
import com.erp.features.tenancy.infrastructure.persistence.PostgresTransactionContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronizationManager;

//SOLID: SRP — ESTE SERVICIO INSERTA EL TENANT NUEVO, SU PERFIL Y LA MEMBRESÍA DEL DUEÑO BAJO LAS POLÍTICAS RLS DE ALTA.
@Service
public class TenantProvisioningService implements TenantProvisioning {
    private final JdbcTemplate jdbc;
    private final PostgresTransactionContext postgresContext;

    public TenantProvisioningService(JdbcTemplate jdbc, PostgresTransactionContext postgresContext) {
        this.jdbc = jdbc;
        this.postgresContext = postgresContext;
    }

    @Override
    public void provisionOwnedTenant(
            TenantId tenantId, ActorId owner, CompanyProfile profile, Set<String> permissions) {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("tenant provisioning requires an actor transaction");
        }
        if (tenantId == null || owner == null || profile == null || permissions == null || permissions.isEmpty()) {
            throw new IllegalArgumentException("tenant provisioning data is required");
        }
        UUID tenant = tenantId.value();
        UUID actor = owner.value();
        postgresContext.setActor(actor.toString());
        postgresContext.setTenantProvisioning(tenant.toString());

        jdbc.update("INSERT INTO tenant (id, status, created_by, updated_by) VALUES (?, 'ACTIVE', ?, ?)",
                tenant, actor, actor);
        jdbc.update("""
                INSERT INTO tenant_profile (tenant_id, company_name, tax_id, contact_name, contact_email,
                                            contact_phone, address, city, country, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tenant, profile.companyName(), profile.taxId(), profile.contactName(), profile.contactEmail(),
                profile.contactPhone(), profile.address(), profile.city(), profile.country(), actor);
        UUID membership = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO tenant_membership (id, tenant_id, actor_id, status, created_by, updated_by)
                VALUES (?, ?, ?, 'ACTIVE', ?, ?)
                """, membership, tenant, actor, actor, actor);
        for (String permission : permissions.stream().sorted().toList()) {
            jdbc.update("""
                    INSERT INTO tenant_membership_permission (tenant_id, membership_id, permission_code)
                    VALUES (?, ?, ?)
                    """, tenant, membership, permission);
        }
        postgresContext.setTenantProvisioning("");
    }
}
