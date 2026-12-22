package com.erp.features.billing.application.dto;

import java.math.BigDecimal;
import java.util.UUID;

//SOLID: SRP — ESTE DTO EXPONE EL ESTADO DE UN INTENTO DE PAGO SIN DATOS SENSIBLES DE LA PASARELA.
public record CheckoutView(
        UUID id,
        String planCode,
        BigDecimal amount,
        String currency,
        String status,
        String providerOrderId) { }
