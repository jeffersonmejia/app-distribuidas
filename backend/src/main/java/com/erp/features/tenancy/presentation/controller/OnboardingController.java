package com.erp.features.tenancy.presentation.controller;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.erp.features.tenancy.api.TenantId;
import com.erp.features.tenancy.infrastructure.OnboardingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — EXPONE ENDPOINTS DE ONBOARDING CON PAYPAL SANDBOX Y APROBACIÓN ADMINISTRATIVA.
@RestController
public class OnboardingController {
    private final OnboardingService service;

    public OnboardingController(OnboardingService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/onboarding/plans")
    public List<OnboardingService.PlanView> plans() {
        return service.listPlans();
    }

    @GetMapping("/api/v1/onboarding/me")
    public OnboardingService.MyOnboardingView myStatus() {
        return service.getMyStatus();
    }

    @PostMapping("/api/v1/onboarding/register")
    public ResponseEntity<OnboardingService.OnboardingRequestView> register(
            @RequestBody OnboardingService.SubmitInput input) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.submitRegistration(input));
    }

    @GetMapping("/api/v1/admin/onboarding/requests")
    public List<OnboardingService.OnboardingRequestView> listAll(@RequestHeader("X-Tenant-ID") UUID tenant) {
        return service.listAllForAdmin(new TenantId(tenant));
    }

    @PostMapping("/api/v1/admin/onboarding/requests/{id}/approve")
    public OnboardingService.OnboardingRequestView approve(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @PathVariable UUID id,
            @RequestBody(required = false) ReviewInput input) {
        return service.approve(new TenantId(tenant), id, input == null ? null : input.notes());
    }

    @PostMapping("/api/v1/admin/onboarding/requests/{id}/reject")
    public OnboardingService.OnboardingRequestView reject(
            @RequestHeader("X-Tenant-ID") UUID tenant,
            @PathVariable UUID id,
            @RequestBody(required = false) ReviewInput input) {
        return service.reject(new TenantId(tenant), id, input == null ? null : input.notes());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("code", "INVALID_REQUEST", "message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflict(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("code", "STATE_CONFLICT", "message", ex.getMessage()));
    }

    public record ReviewInput(String notes) { }
}
