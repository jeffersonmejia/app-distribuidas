package com.erp.features.billing.domain.model;

//SOLID: SRP — ESTE TIPO ENUMERA LOS ESTADOS DE UN INTENTO DE PAGO.
public enum CheckoutStatus {
    CREATED,
    PAID,
    COMPLETED,
    CANCELLED
}
