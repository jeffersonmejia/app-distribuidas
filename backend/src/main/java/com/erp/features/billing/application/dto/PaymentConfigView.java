package com.erp.features.billing.application.dto;

//SOLID: SRP — ESTE DTO ENTREGA AL FRONTEND SOLO LA CONFIGURACIÓN PÚBLICA DE LA PASARELA.
public record PaymentConfigView(String provider, boolean configured, String clientId, String environment, String currency) { }
