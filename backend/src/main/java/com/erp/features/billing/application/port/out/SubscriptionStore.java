package com.erp.features.billing.application.port.out;

import java.time.Instant;
import java.util.UUID;

//SOLID: ISP — ESTE PUERTO REGISTRA LA SUSCRIPCIÓN ACTIVA DEL TENANT RECIÉN CREADO.
public interface SubscriptionStore {
    void insertActive(UUID tenantId, String planCode, UUID checkoutId, UUID createdBy, Instant startedAt, Instant periodEnd);
}
