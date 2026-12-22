package com.erp.features.tenancy.infrastructure;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import com.erp.features.tenancy.api.TenantAccess;
import com.erp.features.tenancy.api.TenantId;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

//SOLID: SRP — GESTIONA EL DIRECTORIO GLOBAL DE USUARIOS, MEMBRESÍAS Y PERMISOS PARA EL ADMINISTRADOR.
@Service
public class AdminDirectoryService {
    public static final int MAX_PAGE_SIZE = 5;
    private static final String ADMIN_PERMISSION = "tenancy:onboarding:manage";

    private final TenantAccess tenantAccess;
    private final JdbcTemplate jdbc;

    public AdminDirectoryService(TenantAccess tenantAccess, JdbcTemplate jdbc) {
        this.tenantAccess = tenantAccess;
        this.jdbc = jdbc;
    }

    public AdminMembershipPage listMemberships(TenantId adminTenant, int rawPage, int rawSize, String rawSearch) {
        int page = Math.max(0, rawPage);
        int size = Math.min(MAX_PAGE_SIZE, Math.max(1, rawSize));
        String searchPattern = (rawSearch == null || rawSearch.isBlank())
                ? null
                : "%" + rawSearch.trim().toLowerCase(Locale.ROOT) + "%";

        return tenantAccess.execute(adminTenant, ADMIN_PERMISSION, context -> {
            String whereClause = """
                    WHERE (? IS NULL
                       OR LOWER(COALESCE(tp.company_name, '')) LIKE ?
                       OR LOWER(CAST(tm.actor_id AS TEXT)) LIKE ?
                       OR LOWER(COALESCE(req.applicant_email, tp.contact_email, '')) LIKE ?
                       OR EXISTS (
                           SELECT 1 FROM tenant_membership_permission p
                           WHERE p.tenant_id = tm.tenant_id
                             AND p.membership_id = tm.id
                             AND LOWER(p.permission_code) LIKE ?
                       ))
                    """;

            Long totalCount = jdbc.queryForObject(
                    """
                    SELECT COUNT(*)
                    FROM tenant_membership tm
                    LEFT JOIN tenant_profile tp ON tp.tenant_id = tm.tenant_id
                    LEFT JOIN LATERAL (
                        SELECT applicant_email
                        FROM onboarding_request r
                        WHERE r.actor_id = tm.actor_id
                        ORDER BY r.created_at DESC
                        LIMIT 1
                    ) req ON true
                    """ + whereClause,
                    Long.class,
                    searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
            long total = totalCount == null ? 0L : totalCount;

            List<AdminMembershipView> rows = jdbc.query(
                    """
                    SELECT tm.id AS membership_id,
                           tm.tenant_id,
                           tm.actor_id,
                           tm.status,
                           tm.created_at,
                           COALESCE(tp.company_name, 'Organización ' || SUBSTRING(CAST(tm.tenant_id AS TEXT), 1, 8)) AS org_name,
                           COALESCE(req.applicant_email, tp.contact_email, '') AS actor_email
                    FROM tenant_membership tm
                    LEFT JOIN tenant_profile tp ON tp.tenant_id = tm.tenant_id
                    LEFT JOIN LATERAL (
                        SELECT applicant_email
                        FROM onboarding_request r
                        WHERE r.actor_id = tm.actor_id
                        ORDER BY r.created_at DESC
                        LIMIT 1
                    ) req ON true
                    """ + whereClause + """
                    ORDER BY tm.created_at DESC, tm.id ASC
                    LIMIT ? OFFSET ?
                    """,
                    (rs, rowNum) -> {
                        UUID membershipId = rs.getObject("membership_id", UUID.class);
                        UUID tenantId = rs.getObject("tenant_id", UUID.class);
                        UUID actorId = rs.getObject("actor_id", UUID.class);
                        List<String> perms = jdbc.queryForList(
                                """
                                SELECT permission_code
                                FROM tenant_membership_permission
                                WHERE tenant_id = ? AND membership_id = ?
                                ORDER BY permission_code ASC
                                """,
                                String.class,
                                tenantId, membershipId);
                        return new AdminMembershipView(
                                membershipId,
                                tenantId,
                                actorId,
                                rs.getString("org_name"),
                                rs.getString("actor_email"),
                                rs.getString("status"),
                                perms,
                                rs.getTimestamp("created_at").toInstant());
                    },
                    searchPattern, searchPattern, searchPattern, searchPattern, searchPattern,
                    size, (long) page * size);

            boolean hasNext = ((long) (page + 1) * size) < total;
            return new AdminMembershipPage(rows, page, size, total, hasNext);
        });
    }

    public AdminMembershipView updateStatus(TenantId adminTenant, UUID membershipId, String rawStatus) {
        if (rawStatus == null) {
            throw new IllegalArgumentException("El estado debe ser ACTIVE o REVOKED.");
        }
        String normalized = rawStatus.trim().toUpperCase(Locale.ROOT);
        if (!"ACTIVE".equals(normalized) && !"REVOKED".equals(normalized)) {
            throw new IllegalArgumentException("El estado debe ser ACTIVE o REVOKED.");
        }
        return tenantAccess.execute(adminTenant, ADMIN_PERMISSION, context -> {
            List<UUID> actorRows = jdbc.queryForList(
                    "SELECT actor_id FROM tenant_membership WHERE id = ?",
                    UUID.class,
                    membershipId);
            if (actorRows.isEmpty()) {
                throw new IllegalArgumentException("Membresía no encontrada.");
            }
            if ("REVOKED".equals(normalized) && actorRows.getFirst().equals(context.actorId().value())) {
                throw new IllegalStateException("No puedes revocar tu propia membresía administrativa.");
            }
            jdbc.update(
                    "UPDATE tenant_membership SET status = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
                    normalized, context.actorId().value(), membershipId);
            return loadById(membershipId);
        });
    }

    public AdminMembershipView updatePermissions(TenantId adminTenant, UUID membershipId, List<String> rawPermissions) {
        if (rawPermissions == null) {
            throw new IllegalArgumentException("La lista de permisos es obligatoria.");
        }
        Set<String> cleanPerms = new LinkedHashSet<>();
        for (String perm : rawPermissions) {
            if (perm != null && !perm.isBlank()) {
                String trimmed = perm.trim();
                if (trimmed.length() > 120) {
                    throw new IllegalArgumentException("Permiso inválido: " + trimmed);
                }
                cleanPerms.add(trimmed);
            }
        }
        return tenantAccess.execute(adminTenant, ADMIN_PERMISSION, context -> {
            List<UUID> tenantRows = jdbc.queryForList(
                    "SELECT tenant_id FROM tenant_membership WHERE id = ?",
                    UUID.class,
                    membershipId);
            if (tenantRows.isEmpty()) {
                throw new IllegalArgumentException("Membresía no encontrada.");
            }
            UUID targetTenantId = tenantRows.getFirst();
            jdbc.update(
                    "DELETE FROM tenant_membership_permission WHERE tenant_id = ? AND membership_id = ?",
                    targetTenantId, membershipId);
            for (String code : cleanPerms) {
                jdbc.update(
                        """
                        INSERT INTO tenant_membership_permission (tenant_id, membership_id, permission_code)
                        VALUES (?, ?, ?)
                        ON CONFLICT DO NOTHING
                        """,
                        targetTenantId, membershipId, code);
            }
            jdbc.update(
                    "UPDATE tenant_membership SET updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
                    context.actorId().value(), membershipId);
            return loadById(membershipId);
        });
    }

    public AdminMembershipView createMembership(
            TenantId adminTenant,
            UUID targetTenantId,
            UUID targetActorId,
            List<String> rawPermissions) {
        UUID resolvedTenant = targetTenantId != null ? targetTenantId : adminTenant.value();
        if (targetActorId == null) {
            throw new IllegalArgumentException("El actorId (UUID del usuario) es obligatorio.");
        }
        Set<String> cleanPerms = sanitizePermissions(rawPermissions == null ? List.of() : rawPermissions);
        return tenantAccess.execute(adminTenant, ADMIN_PERMISSION, context -> {
            UUID membershipId = UUID.randomUUID();
            int inserted = jdbc.update(
                    """
                    INSERT INTO tenant_membership (id, tenant_id, actor_id, status, created_by, updated_by)
                    VALUES (?, ?, ?, 'ACTIVE', ?, ?)
                    ON CONFLICT (tenant_id, actor_id) DO NOTHING
                    """,
                    membershipId, resolvedTenant, targetActorId, context.actorId().value(), context.actorId().value());
            if (inserted == 0) {
                throw new IllegalStateException("El usuario ya tiene una membresía registrada en esa organización.");
            }
            for (String code : cleanPerms) {
                jdbc.update(
                        """
                        INSERT INTO tenant_membership_permission (tenant_id, membership_id, permission_code)
                        VALUES (?, ?, ?)
                        ON CONFLICT DO NOTHING
                        """,
                        resolvedTenant, membershipId, code);
            }
            return loadById(membershipId);
        });
    }

    public void deleteMembership(TenantId adminTenant, UUID membershipId) {
        tenantAccess.execute(adminTenant, ADMIN_PERMISSION, context -> {
            List<UUID> actorRows = jdbc.queryForList(
                    "SELECT actor_id FROM tenant_membership WHERE id = ?",
                    UUID.class,
                    membershipId);
            if (actorRows.isEmpty()) {
                throw new IllegalArgumentException("Membresía no encontrada.");
            }
            if (actorRows.getFirst().equals(context.actorId().value())) {
                throw new IllegalStateException("No puedes eliminar tu propia membresía administrativa.");
            }
            jdbc.update("DELETE FROM tenant_membership_permission WHERE membership_id = ?", membershipId);
            jdbc.update("DELETE FROM tenant_membership WHERE id = ?", membershipId);
            return null;
        });
    }

    private static Set<String> sanitizePermissions(List<String> rawPermissions) {
        Set<String> cleanPerms = new LinkedHashSet<>();
        for (String perm : rawPermissions) {
            if (perm != null && !perm.isBlank()) {
                String trimmed = perm.trim();
                if (trimmed.length() > 120) {
                    throw new IllegalArgumentException("Permiso inválido: " + trimmed);
                }
                cleanPerms.add(trimmed);
            }
        }
        return cleanPerms;
    }

    private AdminMembershipView loadById(UUID membershipId) {
        return jdbc.queryForObject(
                """
                SELECT tm.id AS membership_id,
                       tm.tenant_id,
                       tm.actor_id,
                       tm.status,
                       tm.created_at,
                       COALESCE(tp.company_name, 'Organización ' || SUBSTRING(CAST(tm.tenant_id AS TEXT), 1, 8)) AS org_name,
                       COALESCE(req.applicant_email, tp.contact_email, '') AS actor_email
                FROM tenant_membership tm
                LEFT JOIN tenant_profile tp ON tp.tenant_id = tm.tenant_id
                LEFT JOIN LATERAL (
                    SELECT applicant_email
                    FROM onboarding_request r
                    WHERE r.actor_id = tm.actor_id
                    ORDER BY r.created_at DESC
                    LIMIT 1
                ) req ON true
                WHERE tm.id = ?
                """,
                (rs, rowNum) -> {
                    UUID tenantId = rs.getObject("tenant_id", UUID.class);
                    List<String> perms = jdbc.queryForList(
                            "SELECT permission_code FROM tenant_membership_permission WHERE tenant_id = ? AND membership_id = ? ORDER BY permission_code ASC",
                            String.class,
                            tenantId, membershipId);
                    return new AdminMembershipView(
                            membershipId,
                            tenantId,
                            rs.getObject("actor_id", UUID.class),
                            rs.getString("org_name"),
                            rs.getString("actor_email"),
                            rs.getString("status"),
                            perms,
                            rs.getTimestamp("created_at").toInstant());
                },
                membershipId);
    }

    public record AdminMembershipView(
            UUID membershipId,
            UUID tenantId,
            UUID actorId,
            String organizationName,
            String actorEmail,
            String status,
            List<String> permissions,
            Instant createdAt) { }

    public record AdminMembershipPage(
            List<AdminMembershipView> items,
            int page,
            int size,
            long total,
            boolean hasNext) { }
}
