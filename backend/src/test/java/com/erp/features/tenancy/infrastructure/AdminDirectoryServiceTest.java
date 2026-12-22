package com.erp.features.tenancy.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.erp.features.identity.api.ActorId;
import com.erp.features.tenancy.api.TenantAccess;
import com.erp.features.tenancy.api.TenantContext;
import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.api.TenantOperation;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

class AdminDirectoryServiceTest {
    private static final UUID ADMIN_TENANT_UUID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID ADMIN_ACTOR_UUID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID OTHER_ACTOR_UUID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final UUID MEMBERSHIP_UUID = UUID.fromString("44444444-4444-4444-4444-444444444444");

    private JdbcTemplate jdbc;
    private AdminDirectoryService service;
    private TenantId adminTenant;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        adminTenant = new TenantId(ADMIN_TENANT_UUID);
        TenantContext ctx = new TenantContext(adminTenant, new ActorId(ADMIN_ACTOR_UUID));
        TenantAccess tenantAccess = new TenantAccess() {
            @Override
            public <T> T execute(TenantId tenantId, String requiredPermission, TenantOperation<T> operation) {
                return operation.apply(ctx);
            }
        };
        service = new AdminDirectoryService(tenantAccess, jdbc);
    }

    @Test
    void listMembershipsPaginatesWithSearchAndMapsRow() throws Exception {
        when(jdbc.queryForObject(anyString(), eq(Long.class), any(), any(), any(), any(), any()))
                .thenReturn(7L);
        when(jdbc.queryForList(anyString(), eq(String.class), eq(ADMIN_TENANT_UUID), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of("crm:read", "pos:write"));

        ResultSet rs = mockResultSet("ACTIVE");
        when(jdbc.query(anyString(), any(RowMapper.class), any(), any(), any(), any(), any(), any(), any()))
                .thenAnswer(inv -> {
                    @SuppressWarnings("unchecked")
                    RowMapper<AdminDirectoryService.AdminMembershipView> mapper = inv.getArgument(1);
                    return List.of(mapper.mapRow(rs, 0));
                });

        AdminDirectoryService.AdminMembershipPage page = service.listMemberships(adminTenant, -1, 99, "  Andina ");
        assertThat(page.page()).isZero();
        assertThat(page.size()).isEqualTo(AdminDirectoryService.MAX_PAGE_SIZE);
        assertThat(page.total()).isEqualTo(7L);
        assertThat(page.hasNext()).isTrue();
        assertThat(page.items()).hasSize(1);
        assertThat(page.items().getFirst().permissions()).containsExactly("crm:read", "pos:write");

        // También cubre búsqueda vacía y total nulo
        when(jdbc.queryForObject(anyString(), eq(Long.class), any(), any(), any(), any(), any()))
                .thenReturn(null);
        AdminDirectoryService.AdminMembershipPage empty = service.listMemberships(adminTenant, 0, 0, "   ");
        assertThat(empty.total()).isZero();
        assertThat(empty.size()).isEqualTo(1);
        assertThat(empty.hasNext()).isFalse();
    }

    @Test
    void updateStatusValidatesAndUpdatesTargetMembership() throws Exception {
        assertThatThrownBy(() -> service.updateStatus(adminTenant, MEMBERSHIP_UUID, null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.updateStatus(adminTenant, MEMBERSHIP_UUID, "PENDING"))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of());
        assertThatThrownBy(() -> service.updateStatus(adminTenant, MEMBERSHIP_UUID, "ACTIVE"))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of(ADMIN_ACTOR_UUID));
        assertThatThrownBy(() -> service.updateStatus(adminTenant, MEMBERSHIP_UUID, "revoked"))
                .isInstanceOf(IllegalStateException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of(OTHER_ACTOR_UUID));
        stubLoadById("REVOKED");

        AdminDirectoryService.AdminMembershipView updated = service.updateStatus(adminTenant, MEMBERSHIP_UUID, "revoked");
        assertThat(updated.status()).isEqualTo("REVOKED");
        verify(jdbc).update(anyString(), eq("REVOKED"), eq(ADMIN_ACTOR_UUID), eq(MEMBERSHIP_UUID));
    }

    @Test
    void updatePermissionsValidatesReplacesAndReloads() throws Exception {
        assertThatThrownBy(() -> service.updatePermissions(adminTenant, MEMBERSHIP_UUID, null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.updatePermissions(adminTenant, MEMBERSHIP_UUID, List.of("a".repeat(121))))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of());
        assertThatThrownBy(() -> service.updatePermissions(adminTenant, MEMBERSHIP_UUID, List.of("crm:read")))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of(ADMIN_TENANT_UUID));
        stubLoadById("ACTIVE");

        AdminDirectoryService.AdminMembershipView updated = service.updatePermissions(
                adminTenant,
                MEMBERSHIP_UUID,
                List.of("  crm:read ", "", "pos:read"));
        assertThat(updated.membershipId()).isEqualTo(MEMBERSHIP_UUID);
    }

    @Test
    void createAndDeleteMembershipCoverValidationConflictAndSuccess() throws Exception {
        assertThatThrownBy(() -> service.createMembership(adminTenant, null, null, List.of()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.createMembership(adminTenant, null, OTHER_ACTOR_UUID, List.of("x".repeat(121))))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.update(anyString(), any(UUID.class), eq(ADMIN_TENANT_UUID), eq(OTHER_ACTOR_UUID), eq(ADMIN_ACTOR_UUID), eq(ADMIN_ACTOR_UUID)))
                .thenReturn(0);
        assertThatThrownBy(() -> service.createMembership(adminTenant, null, OTHER_ACTOR_UUID, null))
                .isInstanceOf(IllegalStateException.class);

        when(jdbc.update(anyString(), any(UUID.class), eq(ADMIN_TENANT_UUID), eq(OTHER_ACTOR_UUID), eq(ADMIN_ACTOR_UUID), eq(ADMIN_ACTOR_UUID)))
                .thenReturn(1);
        stubLoadById("ACTIVE");
        AdminDirectoryService.AdminMembershipView created = service.createMembership(
                adminTenant,
                ADMIN_TENANT_UUID,
                OTHER_ACTOR_UUID,
                List.of(" crm:read ", " "));
        assertThat(created.status()).isEqualTo("ACTIVE");

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of());
        assertThatThrownBy(() -> service.deleteMembership(adminTenant, MEMBERSHIP_UUID))
                .isInstanceOf(IllegalArgumentException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of(ADMIN_ACTOR_UUID));
        assertThatThrownBy(() -> service.deleteMembership(adminTenant, MEMBERSHIP_UUID))
                .isInstanceOf(IllegalStateException.class);

        when(jdbc.queryForList(anyString(), eq(UUID.class), eq(MEMBERSHIP_UUID)))
                .thenReturn(List.of(OTHER_ACTOR_UUID));
        service.deleteMembership(adminTenant, MEMBERSHIP_UUID);
        verify(jdbc).update("DELETE FROM tenant_membership_permission WHERE membership_id = ?", MEMBERSHIP_UUID);
        verify(jdbc).update("DELETE FROM tenant_membership WHERE id = ?", MEMBERSHIP_UUID);
    }

    private ResultSet mockResultSet(String status) throws Exception {
        ResultSet rs = mock(ResultSet.class);
        when(rs.getObject("membership_id", UUID.class)).thenReturn(MEMBERSHIP_UUID);
        when(rs.getObject("tenant_id", UUID.class)).thenReturn(ADMIN_TENANT_UUID);
        when(rs.getObject("actor_id", UUID.class)).thenReturn(OTHER_ACTOR_UUID);
        when(rs.getString("org_name")).thenReturn("Andina S.A.");
        when(rs.getString("actor_email")).thenReturn("user@andina.test");
        when(rs.getString("status")).thenReturn(status);
        when(rs.getTimestamp("created_at")).thenReturn(Timestamp.from(Instant.parse("2026-12-22T00:00:00Z")));
        return rs;
    }

    private void stubLoadById(String status) throws Exception {
        ResultSet rs = mockResultSet(status);
        when(jdbc.queryForList(anyString(), eq(String.class), eq(ADMIN_TENANT_UUID), any(UUID.class)))
                .thenReturn(List.of("crm:read"));
        when(jdbc.queryForObject(anyString(), any(RowMapper.class), any(UUID.class)))
                .thenAnswer(inv -> {
                    @SuppressWarnings("unchecked")
                    RowMapper<AdminDirectoryService.AdminMembershipView> mapper = inv.getArgument(1);
                    return mapper.mapRow(rs, 0);
                });
    }
}
