package com.erp.features.billing.presentation.controller;

import java.util.List;
import java.util.UUID;

import com.erp.features.billing.application.dto.CheckoutView;
import com.erp.features.billing.application.dto.OnboardingStatusView;
import com.erp.features.billing.application.dto.PlanView;
import com.erp.features.billing.application.dto.RegistrationResult;
import com.erp.features.billing.application.usecase.BillingException;
import com.erp.features.billing.application.usecase.OnboardingService;
import com.erp.features.billing.presentation.request.CompanyRegistrationRequest;
import com.erp.features.billing.presentation.request.StartCheckoutRequest;
import com.erp.features.tenancy.api.CompanyProfile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

//SOLID: SRP — ESTE CONTROLADOR EXPONE EL REGISTRO OBLIGATORIO CON PLAN Y PAGO. NO REQUIERE X-Tenant-ID:
//EL ACTOR TODAVÍA NO TIENE EMPRESA, SOLO UN JWT VÁLIDO.
@RestController
@RequestMapping("/api/v1/billing")
public class BillingController {
    private final OnboardingService onboarding;

    public BillingController(OnboardingService onboarding) {
        this.onboarding = onboarding;
    }

    @GetMapping("/plans")
    public List<PlanView> plans() {
        return onboarding.listPlans();
    }

    @GetMapping("/onboarding")
    public OnboardingStatusView status() {
        return onboarding.status();
    }

    @PostMapping("/checkouts")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutView startCheckout(@RequestBody StartCheckoutRequest request) {
        return onboarding.startCheckout(request == null ? null : request.planCode());
    }

    @PostMapping("/checkouts/{checkoutId}/capture")
    public CheckoutView capture(@PathVariable UUID checkoutId) {
        return onboarding.capture(checkoutId);
    }

    @PostMapping("/checkouts/{checkoutId}/registration")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResult register(
            @PathVariable UUID checkoutId, @RequestBody CompanyRegistrationRequest request) {
        return onboarding.register(checkoutId, profile(request));
    }

    private static CompanyProfile profile(CompanyRegistrationRequest request) {
        if (request == null) {
            throw new BillingException("INVALID_COMPANY_DATA");
        }
        if (!Boolean.TRUE.equals(request.acceptedTerms())) {
            throw new BillingException("TERMS_NOT_ACCEPTED");
        }
        try {
            return new CompanyProfile(request.companyName(), request.taxId(), request.contactName(),
                    request.contactEmail(), request.contactPhone(), request.address(), request.province(),
                    request.city(), request.country(), true);
        } catch (IllegalArgumentException exception) {
            throw new BillingException("INVALID_COMPANY_DATA", exception);
        }
    }
}
