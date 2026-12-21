package com.erp.features.billing.domain.model;

import java.math.BigDecimal;
import java.util.UUID;

//SOLID: SRP — ESTE MODELO REPRESENTA UN INTENTO DE PAGO DE UN PLAN POR PARTE DE UN ACTOR SIN EMPRESA.
public record Checkout(
        UUID id,
        UUID actorId,
        String planCode,
        BigDecimal amount,
        String currency,
        String providerOrderId,
        String providerCaptureId,
        CheckoutStatus status,
        UUID tenantId) {
    public static final String CURRENCY = "USD";

    public static Checkout create(UUID id, UUID actorId, Plan plan) {
        return new Checkout(id, actorId, plan.code(), plan.priceUsd(), CURRENCY, null, null, CheckoutStatus.CREATED, null);
    }

    //SOLID: SRP — VERIFICA QUE LO COBRADO POR LA PASARELA COINCIDE EXACTAMENTE CON ESTE CHECKOUT.
    public boolean matchesPayment(BigDecimal paidAmount, String paidCurrency, String reference) {
        return paidAmount != null && paidAmount.compareTo(amount) == 0
                && currency.equals(paidCurrency)
                && id.toString().equals(reference);
    }
}
