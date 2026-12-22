package com.erp.features.billing.application.dto;

import java.util.List;

//SOLID: SRP — ESTE DTO INDICA EN QUÉ PASO DEL REGISTRO OBLIGATORIO ESTÁ EL ACTOR.
public record OnboardingStatusView(
        String step,
        List<PlanView> plans,
        CheckoutView checkout,
        PaymentConfigView payment) {
    public static final String SELECT_PLAN = "SELECT_PLAN";
    public static final String COMPANY_DETAILS = "COMPANY_DETAILS";
    public static final String COMPLETED = "COMPLETED";
}
