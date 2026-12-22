package com.erp.features.tenancy.presentation.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService.AdminMembershipPage;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService.AdminMembershipView;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

//SOLID: SRP — VERIFICA EL CONTROLADOR ADMINISTRATIVO DE USUARIOS Y PERMISOS.
class AdminDirectoryControllerTest {
    private static final UUID TENANT_ID = UUID.fromString("10000000-0000-4000-8000-000000000001");
    private static final UUID MEMBERSHIP_ID = UUID.fromString("20000000-0000-4000-8000-000000000002");
    private static final UUID ACTOR_ID = UUID.fromString("30000000-0000-4000-8000-000000000003");

    @Test
    void listsUpdatesStatusAndPermissionsAndHandlesErrors() {
        AdminDirectoryService service = mock(AdminDirectoryService.class);
        AdminDirectoryController controller = new AdminDirectoryController(service);

        AdminMembershipView sample = new AdminMembershipView(
                MEMBERSHIP_ID, TENANT_ID, ACTOR_ID, "Organización Demo", "admin@demo.com",
                "ACTIVE", List.of("crm:customers:read", "pos:sale:create"), Instant.now());
        AdminMembershipPage page = new AdminMembershipPage(List.of(sample), 0, 5, 1, false);

        when(service.listMemberships(eq(new TenantId(TENANT_ID)), eq(0), eq(5), eq("demo"))).thenReturn(page);
        assertEquals(1, controller.list(TENANT_ID, 0, 5, "demo").items().size());

        when(service.updateStatus(eq(new TenantId(TENANT_ID)), eq(MEMBERSHIP_ID), eq("REVOKED"))).thenReturn(sample);
        controller.updateStatus(TENANT_ID, MEMBERSHIP_ID, new AdminDirectoryController.StatusUpdateRequest("REVOKED"));
        verify(service).updateStatus(new TenantId(TENANT_ID), MEMBERSHIP_ID, "REVOKED");

        when(service.updatePermissions(eq(new TenantId(TENANT_ID)), eq(MEMBERSHIP_ID), any())).thenReturn(sample);
        controller.updatePermissions(
                TENANT_ID,
                MEMBERSHIP_ID,
                new AdminDirectoryController.PermissionsUpdateRequest(List.of("crm:customers:read")));
        verify(service).updatePermissions(new TenantId(TENANT_ID), MEMBERSHIP_ID, List.of("crm:customers:read"));

        when(service.createMembership(eq(new TenantId(TENANT_ID)), eq(TENANT_ID), eq(ACTOR_ID), any())).thenReturn(sample);
        assertEquals(
                HttpStatus.CREATED,
                controller.create(
                        TENANT_ID,
                        new AdminDirectoryController.CreateMembershipRequest(TENANT_ID, ACTOR_ID, List.of("crm:customers:read")))
                        .getStatusCode());

        assertEquals(HttpStatus.NO_CONTENT, controller.delete(TENANT_ID, MEMBERSHIP_ID).getStatusCode());
        verify(service).deleteMembership(new TenantId(TENANT_ID), MEMBERSHIP_ID);

        assertEquals(HttpStatus.BAD_REQUEST, controller.badRequest(new IllegalArgumentException("bad")).getStatusCode());
        assertEquals(HttpStatus.CONFLICT, controller.conflict(new IllegalStateException("conflict")).getStatusCode());
    }

    @Test
    void serviceRejectsInvalidStatusAndNullPermissions() {
        AdminDirectoryService service = new AdminDirectoryService(mock(), mock());
        assertThrows(IllegalArgumentException.class, () -> service.updateStatus(new TenantId(TENANT_ID), MEMBERSHIP_ID, "BOGUS"));
        assertThrows(IllegalArgumentException.class, () -> service.updatePermissions(new TenantId(TENANT_ID), MEMBERSHIP_ID, null));
    }
}
