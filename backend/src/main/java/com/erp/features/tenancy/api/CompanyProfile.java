package com.erp.features.tenancy.api;

import java.util.Locale;
import java.util.regex.Pattern;

//SOLID: SRP — ESTE CONTRATO TRANSPORTA Y VALIDA LOS DATOS DE LA EMPRESA QUE SE REGISTRA.
public record CompanyProfile(
        String companyName,
        String taxId,
        String contactName,
        String contactEmail,
        String contactPhone,
        String address,
        String city,
        String country) {
    private static final Pattern TAX_ID = Pattern.compile("^[0-9A-Za-z-]{5,20}$");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE = Pattern.compile("^[0-9+() -]{7,30}$");
    private static final Pattern COUNTRY = Pattern.compile("^[A-Z]{2}$");

    public CompanyProfile {
        companyName = required(companyName, 160);
        taxId = required(taxId, 20);
        contactName = required(contactName, 120);
        contactEmail = required(contactEmail, 254).toLowerCase(Locale.ROOT);
        contactPhone = required(contactPhone, 30);
        address = required(address, 250);
        city = required(city, 80);
        country = required(country, 2).toUpperCase(Locale.ROOT);
        if (!TAX_ID.matcher(taxId).matches() || !EMAIL.matcher(contactEmail).matches()
                || !PHONE.matcher(contactPhone).matches() || !COUNTRY.matcher(country).matches()) {
            throw new IllegalArgumentException("invalid company profile");
        }
    }

    private static String required(String value, int maxLength) {
        if (value == null || value.isBlank() || value.strip().length() > maxLength) {
            throw new IllegalArgumentException("invalid company profile");
        }
        return value.strip();
    }
}
