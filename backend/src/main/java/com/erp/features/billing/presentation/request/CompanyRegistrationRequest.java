package com.erp.features.billing.presentation.request;

//SOLID: SRP — ESTA SOLICITUD TRANSPORTA LOS DATOS DE LA EMPRESA CAPTURADOS EN EL REGISTRO.
public record CompanyRegistrationRequest(
        String companyName,
        String taxId,
        String contactName,
        String contactEmail,
        String contactPhone,
        String address,
        String city,
        String country) { }
