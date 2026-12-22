package com.erp.features.billing.application.dto;

import java.util.UUID;

//SOLID: SRP — ESTE DTO DEVUELVE EL TENANT CREADO AL TERMINAR EL REGISTRO.
public record RegistrationResult(UUID tenantId, String planCode) { }
