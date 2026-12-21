package com.erp.features.billing.domain.model;

import java.math.BigDecimal;
import java.util.Set;

//SOLID: SRP — ESTE MODELO REPRESENTA UN PLAN DE SUSCRIPCIÓN CON SU PRECIO Y LOS PERMISOS QUE OTORGA.
public record Plan(
        String code,
        String name,
        String description,
        BigDecimal priceUsd,
        int billingPeriodMonths,
        int maxUsers,
        int sortOrder,
        Set<String> permissions) {
    public Plan {
        if (code == null || code.isBlank() || priceUsd == null || priceUsd.signum() <= 0
                || billingPeriodMonths < 1 || permissions == null || permissions.isEmpty()) {
            throw new IllegalArgumentException("invalid plan");
        }
        permissions = Set.copyOf(permissions);
    }
}
