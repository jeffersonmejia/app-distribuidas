package com.erp.features.billing.presentation.request;

//SOLID: SRP — ESTA SOLICITUD SOLO INDICA EL PLAN; EL PRECIO SIEMPRE LO DECIDE EL SERVIDOR.
public record StartCheckoutRequest(String planCode) { }
