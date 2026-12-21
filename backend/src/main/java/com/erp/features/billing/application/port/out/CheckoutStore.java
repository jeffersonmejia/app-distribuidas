package com.erp.features.billing.application.port.out;

import java.util.Optional;
import java.util.UUID;

import com.erp.features.billing.domain.model.Checkout;

//SOLID: ISP — ESTE PUERTO PERSISTE LOS INTENTOS DE PAGO DEL ACTOR (DEBE USARSE DENTRO DE ActorTransactions).
public interface CheckoutStore {
    void insert(Checkout checkout);

    Optional<Checkout> find(UUID id);

    Optional<Checkout> findPaid(UUID actorId);

    void cancelOpen(UUID actorId);

    void attachProviderOrder(UUID id, String providerOrderId);

    boolean markPaid(UUID id, String providerCaptureId, UUID reservedTenantId);

    boolean markCompleted(UUID id);
}
