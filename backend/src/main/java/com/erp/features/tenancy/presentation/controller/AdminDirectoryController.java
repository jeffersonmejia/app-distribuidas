package com.erp.features.tenancy.presentation.controller;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService.AdminMembershipPage;
import com.erp.features.tenancy.infrastructure.AdminDirectoryService.AdminMembershipView;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — EXPONE GESTIÓN ADMINISTRATIVA DE USUARIOS, MEMBRESÍAS Y PERMISOS (PAGINADO MÁX. 5).
@RestController
@RequestMapping("/api/v1/admin/memberships")
public class AdminDirectoryController {
    private final AdminDirectoryService directory;

    public AdminDirectoryController(AdminDirectoryService directory) {
        this.directory = directory;
    }

    @GetMapping
    public AdminMembershipPage list(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(required = false) String search) {
        return directory.listMemberships(new TenantId(tenant), page, size, search);
    }

    @PatchMapping("/{membershipId}/status")
    public AdminMembershipView updateStatus(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @PathVariable UUID membershipId,
            @RequestBody(required = false) StatusUpdateRequest request) {
        return directory.updateStatus(new TenantId(tenant), membershipId, request == null ? null : request.status());
    }

    @PutMapping("/{membershipId}/permissions")
    public AdminMembershipView updatePermissions(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @PathVariable UUID membershipId,
            @RequestBody(required = false) PermissionsUpdateRequest request) {
        return directory.updatePermissions(
                new TenantId(tenant),
                membershipId,
                request == null ? null : request.permissions());
    }

    @PostMapping
    public ResponseEntity<AdminMembershipView> create(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @RequestBody(required = false) CreateMembershipRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Datos de usuario obligatorios.");
        }
        AdminMembershipView created = directory.createMembership(
                new TenantId(tenant),
                request.tenantId(),
                request.actorId(),
                request.permissions());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{membershipId}")
    public ResponseEntity<Void> delete(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @PathVariable UUID membershipId) {
        directory.deleteMembership(new TenantId(tenant), membershipId);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("code", "INVALID_REQUEST", "message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflict(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("code", "STATE_CONFLICT", "message", ex.getMessage()));
    }

    public record StatusUpdateRequest(String status) { }

    public record PermissionsUpdateRequest(List<String> permissions) { }

    public record CreateMembershipRequest(UUID tenantId, UUID actorId, List<String> permissions) { }
}
